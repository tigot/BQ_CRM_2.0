<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\LeadResource;
use App\Models\Client;
use App\Models\Lead;
use App\Models\Note;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

final class LeadController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('leads.view');
        if (!$request->user()->hasRole(['super_admin', 'administrator']) && !$request->user()->pipeline_enabled) {
            abort(403, 'Доступ к лидам отключен администратором');
        }
        $query = Lead::with(['assignedUser', 'notes.author'])
            ->when($request->status, fn($q) => $q->byStatus($request->status))
            ->when($request->source, fn($q) => $q->bySource($request->source))
            ->when($request->assigned_to, fn($q) => $q->assignedTo((int)$request->assigned_to))
            ->when($request->search, function ($q) use ($request) {
                $search = '%' . $request->search . '%';
                $q->where(function($q) use ($search) {
                    $q->where('name', 'like', $search)
                      ->orWhere('phone', 'like', $search)
                      ->orWhere('email', 'like', $search)
                      ->orWhere('company', 'like', $search);
                });
            })
            ->latest();

        return LeadResource::collection($query->paginate($request->per_page ?? 20));
    }

    public function store(Request $request): JsonResponse
    {
        Gate::authorize('leads.create');
        if (!$request->user()->hasRole(['super_admin', 'administrator']) && !$request->user()->pipeline_enabled) {
            abort(403, 'Доступ к лидам отключен администратором');
        }
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string'],
            'email' => ['nullable', 'email'],
            'company' => ['nullable', 'string'],
            'source' => ['required', 'in:whatsapp,phone,website,referral,other'],
            'status' => ['sometimes', 'in:new,contacted,qualified,proposal,negotiation,won,lost'],
            'assigned_to' => ['nullable', 'exists:users,id'],
            'value' => ['nullable', 'numeric', 'min:0'],
            'tags' => ['nullable', 'array'],
        ]);

        $lead = Lead::create($data);
        $lead->load(['assignedUser', 'notes.author']);

        return response()->json(new LeadResource($lead), 201);
    }

    public function show(Lead $lead): LeadResource
    {
        \Illuminate\Support\Facades\Gate::authorize('leads.view');
        $lead->load(['assignedUser', 'notes.author', 'deals', 'conversations']);
        return new LeadResource($lead);
    }

    public function update(Request $request, Lead $lead): LeadResource
    {
        \Illuminate\Support\Facades\Gate::authorize('leads.edit');
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'phone' => ['sometimes', 'string'],
            'email' => ['nullable', 'email'],
            'company' => ['nullable', 'string'],
            'source' => ['sometimes', 'in:whatsapp,phone,website,referral,other'],
            'status' => ['sometimes', 'in:new,contacted,qualified,proposal,negotiation,won,lost'],
            'assigned_to' => ['nullable', 'exists:users,id'],
            'value' => ['nullable', 'numeric', 'min:0'],
            'tags' => ['nullable', 'array'],
        ]);

        $lead->update($data);
        $lead->load(['assignedUser', 'notes.author']);

        return new LeadResource($lead);
    }

    public function destroy(Lead $lead): JsonResponse
    {
        \Illuminate\Support\Facades\Gate::authorize('leads.delete');
        $lead->delete();
        return response()->json(['message' => 'Лид удалён']);
    }

    public function addNote(Request $request, Lead $lead): JsonResponse
    {
        $data = $request->validate([
            'content' => ['required', 'string'],
        ]);

        $note = Note::create([
            'content' => $data['content'],
            'author_id' => $request->user()->id,
            'notable_type' => Lead::class,
            'notable_id' => $lead->id,
        ]);

        /** @var \App\Models\User $author */
        $author = $note->author()->first();

        return response()->json([
            'id' => (string) $note->id,
            'content' => $note->content,
            'authorId' => (string) $note->author_id,
            'authorName' => $author->name,
            'createdAt' => $note->created_at->toISOString(),
        ], 201);
    }

    public function updateStatus(Request $request, Lead $lead): LeadResource
    {
        $data = $request->validate([
            'status' => ['required', 'in:new,contacted,qualified,proposal,negotiation,won,lost'],
        ]);
        $lead->update($data);
        return new LeadResource($lead);
    }

    public function convert(Request $request, Lead $lead): JsonResponse
    {
        if ($lead->client) {
            return response()->json(['error' => 'Лид уже конвертирован в клиента'], 422);
        }

        $client = Client::create([
            'name' => $lead->name,
            'phone' => $lead->phone,
            'email' => $lead->email,
            'company' => $lead->company,
            'lead_id' => $lead->id,
            'assigned_to' => $lead->assigned_to,
            'tags' => $lead->tags,
        ]);

        // ПЕРЕПРИВЯЗКА всей истории
        // 1. Диалоги WhatsApp
        \App\Models\Conversation::where('lead_id', $lead->id)
            ->update([
                'client_id' => $client->id,
                'lead_id' => null
            ]);

        // 2. Звонки
        \App\Models\Call::where('lead_id', $lead->id)
            ->update([
                'client_id' => $client->id,
                'lead_id' => null
            ]);

        // 3. Сделки
        \App\Models\Deal::where('lead_id', $lead->id)
            ->update([
                'client_id' => $client->id,
                'lead_id' => null
            ]);

        $lead->update(['status' => 'won']);

        return response()->json([
            'message' => 'Лид конвертирован в клиента. Вся история (чаты, звонки, сделки) перенесена.',
            'client_id' => $client->id,
        ]);
    }
}
