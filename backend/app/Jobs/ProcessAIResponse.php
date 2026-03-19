<?php

declare(strict_types=1);

namespace App\Jobs;

use App\Events\MessageReceived;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\Holiday;
use App\Models\WeatherForecast;
use App\Models\AIMemory;
use App\Services\WhatsAppService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use OpenAI\Laravel\Facades\OpenAI;

final class ProcessAIResponse implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;
    public int $backoff = 10;

    public function __construct(
        private readonly Conversation $conversation,
        private readonly Message $incomingMessage,
    ) {}

    public function handle(WhatsAppService $whatsAppService): void
    {
        // Принудительно обновляем данные диалога из БД
        $conversation = $this->conversation->fresh(['currentAgent', 'whatsappAccount']);
        
        if (!$conversation || !$conversation->current_agent_id) {
            return;
        }

        // --- ЛОГИКА НАКОПЛЕНИЯ (Debouncing) ---
        // Если в этом диалоге есть сообщение от КЛИЕНТА, пришедшее ПОСЛЕ текущего сообщения (входящего в этот Job),
        // значит клиент еще пишет, и мы пропускаем этот ответ. Ответит следующая задача в очереди.
        $hasNewerMessage = $conversation->messages()
            ->where('sender', 'client')
            ->where('timestamp', '>', $this->incomingMessage->timestamp)
            ->exists();

        if ($hasNewerMessage) {
            logger()->debug("[AI Debounce] Пропуск ответа для диалога {$conversation->id}, т.к. пришло новое сообщение.");
            return;
        }

        $agent = $conversation->currentAgent;
        if (!$agent || !$agent->is_active) {
            return;
        }

        // Загрузить контекст (последние сообщения)
        $contextMessages = $conversation->messages()
            ->latest('timestamp')
            ->limit($agent->max_context_messages ?? 20)
            ->get()
            ->reverse();

        $aiText = '';
        try {
            // Принудительно используем 2.5 flash если не задано иное
            $model = $agent->model ?: 'gemini-2.5-flash';
            
            if (str_contains(strtolower((string)$model), 'gemini')) {
                $aiText = $this->getGeminiResponse($agent, $contextMessages);
            } else {
                $aiText = $this->getOpenAIResponse($agent, $contextMessages);
            }

            if (empty($aiText)) {
                logger()->warning('AI Job: пустой ответ', ['conversation' => $conversation->id]);
                return;
            }

            // ПРОВЕРКА НА МАРШРУТИЗАЦИЮ (Команда ROUTE_TO: ID)
            if (preg_match('/ROUTE_TO:\s*(\d+)/i', $aiText, $matches)) {
                $targetAgentId = (int) $matches[1];
                
                // Защита от зацикливания (не переключать на того же самого)
                if ($targetAgentId != $agent->id) {
                    logger()->info("[AI Router] Динамическое переключение через ИИ", [
                        'conv_id' => $conversation->id,
                        'from' => $agent->id,
                        'to' => $targetAgentId
                    ]);

                    $conversation->update(['current_agent_id' => $targetAgentId]);
                    
                    // Сразу запускаем обработку для нового агента, чтобы клиент не ждал
                    self::dispatch($conversation, $this->incomingMessage);
                    return;
                }
            }

            // ПРОВЕРКА НА КОМАНДУ УСТАНОВКИ ИМЕНИ (SET_NAME: Имя)
            if (preg_match('/SET_NAME:\s*([^\n\r.]+)/i', $aiText, $nameMatches)) {
                $newName = trim($nameMatches[1]);
                $conversation->update(['client_name' => $newName]);
                
                // Создаем или обновляем лида
                $lead = \App\Models\Lead::updateOrCreate(
                    ['phone' => $conversation->client_phone],
                    ['name' => $newName, 'source' => 'whatsapp']
                );
                
                // Создаем или обновляем клиента
                $client = \App\Models\Client::updateOrCreate(
                    ['phone' => $conversation->client_phone],
                    ['name' => $newName, 'lead_id' => $lead->id]
                );

                $conversation->update([
                    'lead_id' => $lead->id,
                    'client_id' => $client->id
                ]);

                // Обновляем название сделки и привязываем клиента
                \App\Models\Deal::where('lead_id', $lead->id)
                    ->update([
                        'title' => 'Диалог WhatsApp: ' . $newName,
                        'client_id' => $client->id
                    ]);
                
                // Очищаем текст от команды перед отправкой клиенту
                $aiText = trim(preg_replace('/SET_NAME:\s*[^\n\r.]+/i', '', $aiText));
            }

            // ПРОВЕРКА НА СМЕНУ СТАТУСА (SET_STATUS: status)
            if (preg_match('/SET_STATUS:\s*(\w+)/i', $aiText, $statusMatches)) {
                $newStatus = trim($statusMatches[1]);
                if ($conversation->lead) {
                    $conversation->lead->update(['status' => $newStatus]);
                }
                $aiText = trim(preg_replace('/SET_STATUS:\s*\w+/i', '', $aiText));
            }

            if (empty($aiText)) {
                logger()->warning('AI Job: пустой ответ после удаления команд', ['conversation' => $conversation->id]);
                return;
            }

            // Сохранить ответ AI в БД
            $aiMessage = Message::create([
                'conversation_id' => $conversation->id,
                'content' => $aiText,
                'from_me' => true,
                'sender' => 'ai',
                'agent_id' => $agent->id,
                'sender_name' => $agent->name,
                'status' => 'sent',
                'timestamp' => now(),
            ]);

            $conversation->updateLastMessage($aiText);

            // Отправить через WhatsApp
            $whatsAppService->sendMessage(
                $conversation->whatsapp_account_id,
                $conversation->client_phone,
                $aiText
            );

            // Бродкаст ответа AI (оборачиваем в try-catch, чтобы ошибка сокета не ломала отправку сообщения)
            try {
                broadcast(new MessageReceived($aiMessage->load('agent')));
            } catch (\Exception $e) {
                logger()->warning('AI Job: ошибка бродкаста (Soketi может быть выключен)', ['error' => $e->getMessage()]);
            }

        } catch (\Exception $e) {
            logger()->error('AI Job: ошибка генерации ответа', [
                'provider' => str_contains($agent->model, 'gemini') ? 'Gemini' : 'OpenAI',
                'error' => $e->getMessage(),
                'conversation' => $conversation->id,
            ]);
            $this->fail($e);
        }
    }

    private function getOpenAIResponse($agent, $contextMessages): string
    {
        $openAIMessages = [
            ['role' => 'system', 'content' => $this->prepareSystemPrompt($agent)],
        ];

        foreach ($contextMessages as $msg) {
            $openAIMessages[] = [
                'role' => $msg->from_me ? 'assistant' : 'user',
                'content' => $msg->content,
            ];
        }

        $response = \OpenAI\Laravel\Facades\OpenAI::chat()->create([
            'model' => $agent->model,
            'messages' => $openAIMessages,
            'max_tokens' => 1000,
            'temperature' => 0.7,
        ]);

        return trim($response->choices[0]->message->content ?? '');
    }

    private function getGeminiResponse($agent, $contextMessages): string
    {
        $apiKey = config('services.google_gemini.api_key');
        $model = $agent->model ?: 'gemini-2.5-flash';
        $url = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$apiKey}";

        $contents = [];
        foreach ($contextMessages as $msg) {
            $contents[] = [
                'role' => $msg->from_me ? 'model' : 'user',
                'parts' => [['text' => $msg->content]]
            ];
        }

        $payload = [
            'contents' => $contents,
            'system_instruction' => [
                'parts' => [['text' => $this->prepareSystemPrompt($agent)]]
            ],
            'generationConfig' => [
                'temperature' => 0.7,
                'maxOutputTokens' => 1000,
            ],
            'safetySettings' => [
                ['category' => 'HARM_CATEGORY_HARASSMENT', 'threshold' => 'BLOCK_NONE'],
                ['category' => 'HARM_CATEGORY_HATE_SPEECH', 'threshold' => 'BLOCK_NONE'],
                ['category' => 'HARM_CATEGORY_SEXUALLY_EXPLICIT', 'threshold' => 'BLOCK_NONE'],
                ['category' => 'HARM_CATEGORY_DANGEROUS_CONTENT', 'threshold' => 'BLOCK_NONE'],
            ],
        ];

        /** @var \Illuminate\Http\Client\Response $response */
        $response = \Illuminate\Support\Facades\Http::acceptJson()
            ->withoutVerifying()
            ->post($url, $payload);

        if (!$response->successful()) {
            $errorBody = $response->body();
            logger()->error('Gemini API Error', ['body' => $errorBody]);
            throw new \Exception("Gemini API error: " . $errorBody);
        }

        $json = $response->json();
        $aiText = trim($json['candidates'][0]['content']['parts'][0]['text'] ?? '');
        
        if (empty($aiText)) {
            logger()->warning('Gemini вернул пустой ответ или заблокировал контент', [
                'response' => $response->json()
            ]);
        }

        return $aiText;
    }

    private function prepareSystemPrompt($agent): string
    {
        /** @var \Carbon\Carbon $now */
        $now = \Carbon\Carbon::now('Asia/Almaty')->locale('ru');
        
        $prompt = "### КОНТЕКСТ СИСТЕМЫ\n";
        $prompt .= "Текущая дата и время: " . $now->translatedFormat('l, d F Y, H:i') . ".\n";
        $prompt .= "ТВОЯ РОЛЬ: **{$agent->name}**\n";
        $prompt .= "ТВОЯ СПЕЦИАЛИЗАЦИЯ: " . ($agent->description ?: 'Общие вопросы') . "\n\n";

        // --- ДАННЫЕ О КЛИЕНТЕ ---
        $prompt .= "### ДАННЫЕ О КЛИЕНТЕ\n";
        $prompt .= "- **Телефон**: {$this->conversation->client_phone}\n";
        
        $clientName = $this->conversation->client_name ?? $this->conversation->lead?->name ?? $this->conversation->client?->name;
        if ($clientName) {
            $prompt .= "- **Имя**: {$clientName}\n";
            $prompt .= "Обращайся к клиенту по имени.\n\n";
        } else {
            $prompt .= "- **Имя**: НЕИЗВЕСТНО\n";
            $prompt .= "ОБЯЗАТЕЛЬНО: Если клиент еще не представился, ты должен вежливо узнать его имя в процессе диалога.\n";
            $prompt .= "Как только клиент назовет свое имя, ты ОБЯЗАН включить в свой ответ скрытую команду `SET_NAME: [Имя]`. Например: `Очень приятно, Иван! SET_NAME: Иван`. (Команда будет удалена из сообщения автоматически).\n\n";
        }

        $prompt .= "### ГЛАВНЫЕ ПРАВИЛА ОБЩЕНИЯ:\n";
        $prompt .= "1. **БУДЬ ЧЕЛОВЕКОМ**: Общайся как живой менеджер Балькарагая. Никаких формальных фраз типа 'Я ИИ-ассистент' или 'Согласно моей базе данных'.\n";
        $prompt .= "2. **ЗАПРЕТ НА ТЕРМИНЫ**: Категорически ЗАПРЕЩЕНО использовать такие слова как 'динамическая память', 'база знаний', 'системный промпт', 'триггеры' или 'команды' в ответе клиенту.\n";
        $prompt .= "3. **ЕДИНСТВО ИНФОРМАЦИИ**: Считай информацию из разделов ниже своими собственными знаниями и опытом. Не ссылайся на источники информации.\n";
        $prompt .= "4. **СТИЛЬ**: Общайся дружелюбно, профессионально, кратко и по делу.\n\n";

        if ($this->conversation->lead) {
            $prompt .= "- **Статус лида**: {$this->conversation->lead->status}\n";
            $prompt .= "Ты можешь менять статус лида командой `SET_STATUS: [status]`. Доступные статусы: new, contacted, qualified, proposal, negotiation, won, lost.\n\n";
        }

        // --- ДИНАМИЧЕСКИЙ СПИСОК АГЕНТОВ ДЛЯ РОУТИНГА ---
        $activeAgents = \App\Models\AIAgent::where('is_active', true)
            ->where('id', '!=', $agent->id)
            ->get(['id', 'name', 'description']);

        if ($activeAgents->isNotEmpty()) {
            $prompt .= "### ПРАВИЛА ПЕРЕКЛЮЧЕНИЯ (ROUTING)\n";
            $prompt .= "Если запрос клиента НЕ относится к твоей специализации, но подходит под описание одного из специалистов ниже, ты ОБЯЗАН ответить СТРОГО одной командой `ROUTE_TO: [ID]`. В этом случае НЕ пиши никакого приветствия или текста, ТОЛЬКО команду.\n\n";
            
            foreach ($activeAgents as $otherAgent) {
                $description = $otherAgent->description ?: 'Нет описания';
                $prompt .= "- **ID {$otherAgent->id}**: {$otherAgent->name} ({$description})\n";
            }
            $prompt .= "\n";
        }

        $prompt .= "### ТВОИ ИНСТРУКЦИИ:\n" . $agent->system_prompt;
        
        if ($agent->knowledge_base) {
            $prompt .= "\n\n### ДОПОЛНИТЕЛЬНАЯ ИНФОРМАЦИЯ (КОНТЕКСТ):\n" . json_encode($agent->knowledge_base, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        }

        // --- ДИНАМИЧЕСКИ ОБУЧЕННАЯ ПАМЯТЬ ---
        $prompt .= "\n\n### АКТУАЛЬНЫЕ ФАКТЫ И ДЕТАЛИ:\n";
        $prompt .= $this->getAiKnowledge();

        // --- КОНТЕКСТ ПОГОДЫ И ПРАЗДНИКОВ ---
        $prompt .= "\n\n### КОНТЕКСТ ОКРУЖАЮЩЕЙ СРЕДЫ (АСТАНА)\n";
        $prompt .= $this->getEnvironmentalContext();
        
        return $prompt;
    }

    /**
     * Получает информацию о погоде и праздниках для ИИ (на следующие 7 дней)
     */
    private function getEnvironmentalContext(): string
    {
        $startDate = now('Asia/Almaty')->format('Y-m-d');
        $endDate = now('Asia/Almaty')->addDays(7)->format('Y-m-d');

        // Праздники
        $holidays = Holiday::whereBetween('date', [$startDate, $endDate])
            ->get()
            ->keyBy(fn($h) => $h->date->format('Y-m-d'));

        // Погода
        $forecasts = WeatherForecast::whereBetween('date', [$startDate, $endDate])
            ->orderBy('date')
            ->get();

        $context = "";

        if ($forecasts->isNotEmpty()) {
            $context .= "** ПРОГНОЗ ПОГОДЫ (Г. АСТАНА) И ТАРИФИКАЦИЯ:**\n";
            foreach ($forecasts as $f) {
                $dateObj = $f->date->copy();
                $dateKey = $dateObj->format('Y-m-d');
                $isHoliday = $holidays->has($dateKey);
                
                // Правило цен: Пятница, Суббота, Воскресенье или Праздник = Выходной тариф
                // Дни недели в Carbon: 5 = Friday, 6 = Saturday, 0 = Sunday
                $dayOfWeek = $dateObj->dayOfWeek;
                $isPricingWeekend = in_array($dayOfWeek, [5, 6, 0]) || $isHoliday;
                
                $priceLabel = $isPricingWeekend ? "ВЫХОДНОЙ ТАРИФ (Праздник или Пятница-Воскресенье)" : "БУДНИЙ ТАРИФ";
                $dateLabel = $dateObj->isToday() ? 'Сегодня' : ($dateObj->isTomorrow() ? 'Завтра' : $dateObj->translatedFormat('d.m (l)'));
                $holidayName = $isHoliday ? "— Праздник: " . $holidays->get($dateKey)->name : "";

                $context .= "- {$dateLabel}: {$f->temp_min}°C..{$f->temp_max}°C, {$f->description} [{$priceLabel}] {$holidayName}\n";
            }
        } else {
            $context .= "Данные о погоде временно недоступны.\n";
        }

        $context .= "\n### ПРАВИЛА ЦЕНООБРАЗОВАНИЯ:\n";
        $context .= "1. Пятница, суббота и воскресенье ВСЕГДА считаются выходными днями.\n";
        $context .= "2. Официальные праздничные дни (указаны выше) ВСЕГДА считаются выходными днями.\n";
        $context .= "3. В эти дни действуют цены выходного дня. В остальные (пн-чт) - цены будних дней.\n";

        $context .= "\nИСПОЛЬЗУЙ ЭТУ ИНФОРМАЦИЮ ПРИ ОБЩЕНИИ: \n";
        $context .= "- Если сегодня/завтра праздник — поздравляй клиента.\n";
        $context .= "- Если обещают дождь/снег — советуй одеться теплее или взять зонт.\n";
        $context .= "- При расчете стоимости ОБЯЗАТЕЛЬНО проверяй день недели и наличие праздника в списке выше.\n";

        return $context;
    }

    /**
     * Получает динамически обученную базу знаний
     */
    private function getAiKnowledge(): string
    {
        $memories = AIMemory::all();
        if ($memories->isEmpty()) {
            return "Динамическая память пуста.\n";
        }

        $context = "";
        foreach ($memories as $m) {
            $status = $m->is_verified ? "" : "(требует уточнения)";
            $context .= "- {$m->content} {$status}\n";
        }
        return $context;
    }

    public function failed(\Throwable $e): void
    {
        logger()->error('ProcessAIResponse Job failed', [
            'conversation_id' => $this->conversation->id,
            'error' => $e->getMessage(),
        ]);
    }
}
