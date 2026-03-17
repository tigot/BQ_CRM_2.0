<?php

declare(strict_types=1);

namespace App\Events;

use App\Models\Message;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

final class MessageReceived implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public readonly Message $message) {}

    public function broadcastOn(): array
    {
        return [
            new Channel('conversations'),
            new Channel("conversation.{$this->message->conversation_id}"),
        ];
    }

    public function broadcastWith(): array
    {
        return [
            'id' => (string) $this->message->id,
            'conversationId' => (string) $this->message->conversation_id,
            'content' => $this->message->content,
            'fromMe' => $this->message->from_me,
            'sender' => $this->message->sender,
            'senderName' => $this->message->sender_name,
            'agentId' => $this->message->agent_id ? (string) $this->message->agent_id : null,
            'agentName' => $this->message->agent?->name,
            'timestamp' => $this->message->timestamp?->toISOString(),
            'status' => $this->message->status,
        ];
    }

    public function broadcastAs(): string
    {
        return 'message.received';
    }
}
