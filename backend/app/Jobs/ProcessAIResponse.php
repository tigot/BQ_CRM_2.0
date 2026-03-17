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
        $conversation = $this->conversation->fresh(['currentAgent']);
        $agent = $conversation?->currentAgent;

        if (!$agent || !$agent->is_active) {
            logger()->info('AI Job: нет активного агента', ['conversation' => $conversation->id]);
            return;
        }

        // Загрузить контекст (последние N сообщений)
        $contextMessages = $conversation->messages()
            ->latest('timestamp')
            ->limit($agent->max_context_messages)
            ->get()
            ->reverse();

        $aiText = '';

        try {
            if (str_contains(strtolower($agent->model), 'gemini')) {
                $aiText = $this->getGeminiResponse($agent, $contextMessages);
            } else {
                $aiText = $this->getOpenAIResponse($agent, $contextMessages);
            }

            if (empty($aiText)) {
                logger()->warning('AI Job: пустой ответ', ['conversation' => $conversation->id]);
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
        $model = $agent->model;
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
            ]
        ];

        $response = \Illuminate\Support\Facades\Http::withoutVerifying()->post($url, $payload);

        if (!$response->successful()) {
            throw new \Exception("Gemini API error: " . $response->body());
        }

        return trim($response->json('candidates.0.content.parts.0.text') ?? '');
    }

    private function prepareSystemPrompt($agent): string
    {
        $now = \Carbon\Carbon::now()->locale('ru');
        $dateTimeInfo = "Текущая дата и время: " . $now->translatedFormat('l, d F Y, H:i') . ".\n";
        $dateTimeInfo .= "Используй эту информацию, если клиент спрашивает о времени, датах или возможности записи.\n\n";

        $prompt = $dateTimeInfo . $agent->system_prompt;
        
        if ($agent->knowledge_base) {
            $prompt .= "\n\n===База знаний===\n" . json_encode($agent->knowledge_base, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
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
