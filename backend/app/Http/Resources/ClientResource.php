<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class ClientResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'name' => $this->name,
            'phone' => $this->phone,
            'email' => $this->email,
            'company' => $this->company,
            'address' => $this->address,
            'leadId' => $this->lead_id ? (string) $this->lead_id : null,
            'assignedTo' => $this->assigned_to ? (string) $this->assigned_to : null,
            'assignedUser' => $this->whenLoaded('assignedUser', fn() => [
                'id' => (string) $this->assignedUser->id,
                'name' => $this->assignedUser->name,
            ]),
            'totalDeals' => $this->total_deals,
            'totalValue' => (float) $this->total_value,
            'tags' => $this->tags ?? [],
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
