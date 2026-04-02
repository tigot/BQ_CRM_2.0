<?php

declare(strict_types=1);

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class ConversationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'whatsappAccountId' => $this->whatsapp_account_id ? (string) $this->whatsapp_account_id : null,
            'instagramAccountId' => $this->instagram_account_id ? (string) $this->instagram_account_id : null,
            'whatsappAccount' => $this->whenLoaded('whatsappAccount', fn() => [
                'id' => (string) $this->whatsappAccount->id,
                'phone' => $this->whatsappAccount->phone,
                'name' => $this->whatsappAccount->name,
            ]),
            'clientPhone' => $this->client_phone,
            'clientName' => $this->client_name,
            'clientId' => $this->client_id ? (string) $this->client_id : null,
            'leadId' => $this->lead_id ? (string) $this->lead_id : null,
            'handledBy' => $this->handled_by,
            'currentAgentId' => $this->current_agent_id ? (string) $this->current_agent_id : null,
            'currentAgent' => $this->whenLoaded('currentAgent', fn() => $this->currentAgent ? [
                'id' => (string) $this->currentAgent->id,
                'name' => $this->currentAgent->name,
            ] : null),
            'assignedManagerId' => $this->assigned_manager_id ? (string) $this->assigned_manager_id : null,
            'assignedManager' => $this->whenLoaded('assignedManager', fn() => $this->assignedManager ? [
                'id' => (string) $this->assignedManager->id,
                'name' => $this->assignedManager->name,
            ] : null),
            'lastMessage' => $this->last_message,
            'lastMessageAt' => $this->last_message_at?->toISOString(),
            'unreadCount' => $this->unread_count,
            'status' => $this->status,
            'createdAt' => $this->created_at->toISOString(),
        ];
    }
}
