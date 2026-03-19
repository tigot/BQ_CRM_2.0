<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class WhatsAppAccount extends Model
{
    use HasFactory;

    protected $table = 'whatsapp_accounts';

    protected $fillable = [
        'phone', 'name', 'status', 'qr_code',
        'session_data', 'assigned_agent_ids', 'is_active', 'is_ai_active',
        'default_agent_id',
    ];

    protected $hidden = ['session_data'];

    protected function casts(): array
    {
        return [
            'assigned_agent_ids' => 'array',
            'is_active' => 'boolean',
            'is_ai_active' => 'boolean',
        ];
    }

    public function conversations(): HasMany
    {
        return $this->hasMany(Conversation::class);
    }

    public function defaultAgent(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(AIAgent::class, 'default_agent_id');
    }

    public function isConnected(): bool
    {
        return $this->status === 'connected';
    }
}
