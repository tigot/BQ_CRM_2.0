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

        // Собрать system prompt
        $systemPrompt = $agent->system_prompt;
        if ($agent->knowledge_base) {
            $systemPrompt .= "\n\n===База знаний===\n" . json_encode($agent->knowledge_base, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        }

        // Построить messages для OpenAI
        $openAIMessages = [
            ['role' => 'system', 'content' => $systemPrompt],
        ];

        foreach ($contextMessages as $msg) {
            $openAIMessages[] = [
                'role' => $msg->from_me ? 'assistant' : 'user',
                'content' => $msg->content,
            ];
        }

        try {
            $response = OpenAI::chat()->create([
                'model' => $agent->model,
                'messages' => $openAIMessages,
                'max_tokens' => 800,
                'temperature' => 0.7,
            ]);

            $aiText = trim($response->choices[0]->message->content ?? '');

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
            logger()->error('AI Job: ошибка OpenAI', [
                'error' => $e->getMessage(),
                'conversation' => $conversation->id,
            ]);
            $this->fail($e);
        }
    }

    public function failed(\Throwable $e): void
    {
        logger()->error('ProcessAIResponse Job failed', [
            'conversation_id' => $this->conversation->id,
            'error' => $e->getMessage(),
        ]);
    }
}
