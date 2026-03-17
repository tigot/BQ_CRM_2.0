<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class MessageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'conversationId' => (string) $this->conversation_id,
            'content' => $this->content,
            'fromMe' => $this->from_me,
            'sender' => $this->sender,
            'senderName' => $this->sender_name,
            'agentId' => $this->agent_id ? (string) $this->agent_id : null,
            'agentName' => $this->whenLoaded('agent', fn() => $this->agent?->name),
            'managerId' => $this->manager_id ? (string) $this->manager_id : null,
            'managerName' => $this->whenLoaded('manager', fn() => $this->manager?->name),
            'status' => $this->status,
            'mediaUrl' => $this->media_url,
            'mediaType' => $this->media_type,
            'timestamp' => $this->timestamp?->toISOString(),
            'createdAt' => $this->created_at->toISOString(),
        ];
    }
}
