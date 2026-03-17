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
