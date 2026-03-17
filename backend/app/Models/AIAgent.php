<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

final class AIAgent extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'ai_agents';

    protected $fillable = [
        'name', 'description', 'role', 'system_prompt',
        'knowledge_base', 'triggers', 'is_active',
        'assigned_whatsapp_ids', 'response_delay', 'model', 'max_context_messages',
    ];

    protected function casts(): array
    {
        return [
            'knowledge_base' => 'array',
            'triggers' => 'array',
            'assigned_whatsapp_ids' => 'array',
            'is_active' => 'boolean',
            'response_delay' => 'integer',
            'max_context_messages' => 'integer',
        ];
    }

    public function conversations(): HasMany
    {
        return $this->hasMany(Conversation::class, 'current_agent_id');
    }

    public function messages(): HasMany
    {
        return $this->hasMany(Message::class, 'agent_id');
    }

    /**
     * Check if this agent handles a given WhatsApp account
     */
    public function handlesWhatsAppAccount(int|string $accountId): bool
    {
        return in_array((string)$accountId, array_map('strval', $this->assigned_whatsapp_ids ?? []));
    }

    /**
     * Check if message triggers this agent
     */
    public function matchesTrigger(string $message): bool
    {
        $message = mb_strtolower($message);
        $triggers = $this->triggers ?? [];
        
        foreach ($triggers as $trigger) {
            $normalizedTrigger = mb_strtolower(trim((string)$trigger));
            // Используем mb_stripos для работы с многобайтными строками (русский язык)
            if (!empty($normalizedTrigger) && mb_stripos($message, $normalizedTrigger) !== false) {
                return true;
            }
        }
        return false;
    }
}
