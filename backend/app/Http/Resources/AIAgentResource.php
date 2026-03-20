<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class AIAgentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'role' => $this->role,
            'systemPrompt' => $this->system_prompt,
            'knowledgeBase' => $this->knowledge_base ?? '',
            'triggers' => $this->triggers ?? [],
            'isActive' => $this->is_active,
            'assignedWhatsAppIds' => array_map('strval', $this->assigned_whatsapp_ids ?? []),
            'responseDelay' => $this->response_delay,
            'model' => $this->model,
            'createdAt' => $this->created_at->toISOString(),
            'updatedAt' => $this->updated_at->toISOString(),
        ];
    }
}
