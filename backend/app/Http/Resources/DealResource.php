<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class DealResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'title' => $this->title,
            'value' => (float) $this->value,
            'stage' => $this->stage,
            'clientId' => $this->client_id ? (string) $this->client_id : null,
            'leadId' => $this->lead_id ? (string) $this->lead_id : null,
            'assignedTo' => (string) $this->assigned_to,
            'assignedUser' => $this->whenLoaded('assignedUser', fn() => [
                'id' => (string) $this->assignedUser->id,
                'name' => $this->assignedUser->name,
            ]),
            'client' => $this->whenLoaded('client', fn() => $this->client ? [
                'id' => (string) $this->client->id,
                'name' => $this->client->name,
                'phone' => $this->client->phone,
            ] : null),
            'lead' => $this->whenLoaded('lead', fn() => $this->lead ? [
                'id' => (string) $this->lead->id,
                'name' => $this->lead->name,
                'phone' => $this->lead->phone,
            ] : null),
            'expectedCloseDate' => $this->expected_close_date?->toDateString(),
            'notes' => $this->whenLoaded('notes', fn() => $this->notes->map(fn($n) => [
                'id' => (string) $n->id,
                'content' => $n->content,
                'authorId' => (string) $n->author_id,
                'authorName' => $n->author?->name ?? '',
                'createdAt' => $n->created_at->toISOString(),
            ])->values()),
            'createdAt' => $this->created_at->toISOString(),
            'updatedAt' => $this->updated_at->toISOString(),
        ];
    }
}
