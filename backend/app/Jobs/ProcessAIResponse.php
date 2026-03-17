<?php

declare(strict_types=1);

namespace App\Jobs;

use App\Events\MessageReceived;
use App\Models\Conversation;
use App\Models\Message;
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
            
            if (str_contains(strtolower($model), 'gemini')) {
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

            // Бродкаст ответа AI
            broadcast(new MessageReceived($aiMessage->load('agent')));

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
            $prompt .= "\n\n### БАЗА ЗНАНИЙ\n" . json_encode($agent->knowledge_base, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        }
        
        return $prompt;
    }

    public function failed(\Throwable $e): void
    {
        logger()->error('ProcessAIResponse Job failed', [
            'conversation_id' => $this->conversation->id,
            'error' => $e->getMessage(),
        ]);
    }
}
