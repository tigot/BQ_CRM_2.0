<?php

declare(strict_types=1);

namespace App\Events;

use App\Models\Call;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

final class IncomingCall implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public readonly Call $call) {}

    public function broadcastOn(): array
    {
        return [
            new PrivateChannel("App.Models.User.{$this->call->manager_id}"),
        ];
    }

    public function broadcastWith(): array
    {
        return [
            'id' => (string) $this->call->id,
            'phone' => $this->call->phone,
            'clientId' => $this->call->client_id ? (string) $this->call->client_id : null,
            'clientName' => $this->call->client_name ?? $this->call->client?->name,
            'leadId' => $this->call->lead_id ? (string) $this->call->lead_id : null,
            'direction' => $this->call->direction,
            'status' => $this->call->status,
            'startedAt' => $this->call->started_at->toISOString(),
        ];
    }

    public function broadcastAs(): string
    {
        return 'incoming.call';
    }
}
