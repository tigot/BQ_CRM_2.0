<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class CallResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'phone' => $this->phone,
            'clientId' => $this->client_id ? (string) $this->client_id : null,
            'clientName' => $this->client_name ?? $this->client?->name,
            'leadId' => $this->lead_id ? (string) $this->lead_id : null,
            'direction' => $this->direction,
            'status' => $this->status,
            'duration' => $this->duration,
            'durationFormatted' => $this->getDurationFormatted(),
            'recordingUrl' => $this->recording_url,
            'notes' => $this->notes,
            'managerId' => (string) $this->manager_id,
            'managerName' => $this->whenLoaded('manager', fn() => $this->manager?->name),
            'sipCallId' => $this->sip_call_id,
            'startedAt' => $this->started_at?->toISOString(),
            'endedAt' => $this->ended_at?->toISOString(),
        ];
    }
}
