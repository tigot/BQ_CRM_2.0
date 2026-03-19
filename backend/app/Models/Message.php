<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class Message extends Model
{
    protected $fillable = [
        'conversation_id', 'content', 'from_me', 'sender',
        'sender_name', 'agent_id', 'manager_id', 'whatsapp_msg_id',
        'status', 'media_url', 'media_type', 'timestamp',
    ];

    protected static function booted()
    {
        static::created(function ($message) {
            // Если пишет менеджер (не ИИ и не клиент)
            if ($message->sender !== 'ai' && $message->sender !== 'client') {
                // Получаем контекст (последний вопрос клиента в этом диалоге)
                $lastClientMessage = $message->conversation->messages()
                    ->where('sender', 'client')
                    ->where('id', '<', $message->id)
                    ->latest()
                    ->first();
                
                \App\Jobs\TrainAIMemory::dispatch($message->content, $lastClientMessage?->content);
            }
        });
    }

    protected function casts(): array
    {
        return [
            'from_me' => 'boolean',
            'timestamp' => 'datetime',
        ];
    }

    public function conversation(): BelongsTo
    {
        return $this->belongsTo(Conversation::class);
    }

    public function agent(): BelongsTo
    {
        return $this->belongsTo(AIAgent::class, 'agent_id');
    }

    public function manager(): BelongsTo
    {
        return $this->belongsTo(User::class, 'manager_id');
    }
}
