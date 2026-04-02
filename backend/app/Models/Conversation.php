<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class Conversation extends Model
{
    use HasFactory;

    protected $fillable = [
        'whatsapp_account_id', 'instagram_account_id', 'client_phone', 'client_name',
        'client_id', 'lead_id', 'handled_by', 'current_agent_id',
        'assigned_manager_id', 'last_message', 'last_message_at',
        'unread_count', 'status',
    ];

    protected function casts(): array
    {
        return [
            'last_message_at' => 'datetime',
            'unread_count' => 'integer',
        ];
    }

    public function whatsappAccount(): BelongsTo
    {
        return $this->belongsTo(WhatsAppAccount::class);
    }

    public function instagramAccount(): BelongsTo
    {
        return $this->belongsTo(InstagramAccount::class);
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class);
    }

    public function currentAgent(): BelongsTo
    {
        return $this->belongsTo(AIAgent::class, 'current_agent_id');
    }

    public function assignedManager(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_manager_id');
    }

    public function messages(): HasMany
    {
        return $this->hasMany(Message::class);
    }

    public function markAsRead(): void
    {
        $this->update(['unread_count' => 0]);
    }

    public function updateLastMessage(string $content): void
    {
        $this->update([
            'last_message' => $content,
            'last_message_at' => now(),
        ]);
    }

    public function handOffToAI(AIAgent $agent): void
    {
        $this->update([
            'handled_by' => 'ai',
            'current_agent_id' => $agent->id,
            'assigned_manager_id' => null,
        ]);
    }

    public function handOffToManager(User $manager): void
    {
        $this->update([
            'handled_by' => 'manager',
            'assigned_manager_id' => $manager->id,
            'current_agent_id' => null,
        ]);
    }
}
