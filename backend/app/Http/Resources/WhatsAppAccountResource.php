<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class WhatsAppAccountResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'phone' => $this->phone,
            'name' => $this->name,
            'status' => $this->status,
            'qrCode' => $this->qr_code,
            'assignedAgentIds' => array_map('strval', $this->assigned_agent_ids ?? []),
            'isActive' => $this->is_active,
            'isAiActive' => $this->is_ai_active,
            'createdAt' => $this->created_at->toISOString(),
        ];
    }
}
