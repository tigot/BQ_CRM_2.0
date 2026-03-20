<?php

declare(strict_types=1);

namespace App\Events;

use App\Models\WhatsAppAccount;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

final class WhatsAppStatusChanged implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public readonly WhatsAppAccount $account) {}

    public function broadcastOn(): array
    {
        return [new \Illuminate\Broadcasting\PrivateChannel('whatsapp')];
    }

    public function broadcastWith(): array
    {
        return [
            'account_id' => (string) $this->account->id,
            'phone' => $this->account->phone,
            'status' => $this->account->status,
            'qr_code' => $this->account->qr_code,
        ];
    }

    public function broadcastAs(): string
    {
        return 'whatsapp.status';
    }
}
