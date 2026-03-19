<?php

declare(strict_types=1);

namespace App\Events;

use App\Models\Conversation;
use App\Models\User;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

final class ConversationHandedOff implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public readonly Conversation $conversation,
        public readonly User $manager,
    ) {}

    /**
     * Отправляем уведомление конкретному менеджеру.
     */
    public function broadcastOn(): array
    {
        return [
            new PrivateChannel("App.Models.User.{$this->manager->id}"),
        ];
    }

    public function broadcastWith(): array
    {
        $clientName = $this->conversation->client_name
            ?? $this->conversation->lead?->name
            ?? $this->conversation->client?->name
            ?? 'Неизвестный';

        return [
            'conversationId' => (string) $this->conversation->id,
            'clientName'     => $clientName,
            'clientPhone'    => $this->conversation->client_phone,
            'leadId'         => $this->conversation->lead_id ? (string) $this->conversation->lead_id : null,
            'clientId'       => $this->conversation->client_id ? (string) $this->conversation->client_id : null,
            'message'        => "{$clientName} готов к бронированию. Передан вам.",
        ];
    }

    public function broadcastAs(): string
    {
        return 'conversation.handed_off';
    }
}
