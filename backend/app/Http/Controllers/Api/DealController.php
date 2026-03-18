<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\DealResource;
use App\Models\Deal;
use App\Models\Client;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

final class DealController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('deals.view');
        if (!$request->user()->hasRole(['super_admin', 'administrator']) && !$request->user()->pipeline_enabled) {
            abort(403, 'Доступ к воронке отключен администратором');
        }

        $query = Deal::with(['assignedUser', 'client', 'lead', 'notes.author'])
            ->when($request->stage, fn($q) => $q->byStage($request->stage))
            ->when($request->assigned_to, fn($q) => $q->where('assigned_to', $request->assigned_to))
            ->latest();

        return DealResource::collection($query->paginate($request->per_page ?? 50));
    }

    public function store(Request $request): JsonResponse
    {
        Gate::authorize('deals.create');
        if (!$request->user()->hasRole(['super_admin', 'administrator']) && !$request->user()->pipeline_enabled) {
            abort(403, 'Доступ к воронке отключен администратором');
        }

        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'value' => ['required', 'numeric', 'min:0'],
            'stage' => ['sometimes', 'in:first_contact,qualification,proposal,negotiation,closed_won,closed_lost'],
            'client_id' => ['nullable', 'exists:clients,id'],
            'lead_id' => ['nullable', 'exists:leads,id'],
            'assigned_to' => ['required', 'exists:users,id'],
            'expected_close_date' => ['nullable', 'date'],
        ]);

        $deal = Deal::create($data);
        $deal->load(['assignedUser', 'client', 'lead']);

        return response()->json(new DealResource($deal), 201);
    }

    public function show(Deal $deal): DealResource
    {
        $deal->load(['assignedUser', 'client', 'lead', 'notes.author']);
        return new DealResource($deal);
    }

    public function update(Request $request, Deal $deal): DealResource
    {
        $data = $request->validate([
            'title' => ['sometimes', 'string'],
            'value' => ['sometimes', 'numeric', 'min:0'],
            'stage' => ['sometimes', 'in:first_contact,qualification,proposal,negotiation,closed_won,closed_lost'],
            'client_id' => ['nullable', 'exists:clients,id'],
            'lead_id' => ['nullable', 'exists:leads,id'],
            'assigned_to' => ['sometimes', 'exists:users,id'],
            'expected_close_date' => ['nullable', 'date'],
        ]);

        $deal->update($data);

        // Пересчитать total у клиента если сделка закрыта
        if (isset($data['stage']) && $deal->client) {
            $deal->client->recalculateTotals();
        }

        $deal->load(['assignedUser', 'client', 'lead']);
        return new DealResource($deal);
    }

    public function destroy(Deal $deal): JsonResponse
    {
        $deal->delete();
        return response()->json(['message' => 'Сделка удалена']);
    }

    public function updateStage(Request $request, Deal $deal): DealResource
    {
        $data = $request->validate([
            'stage' => ['required', 'in:first_contact,qualification,proposal,negotiation,closed_won,closed_lost'],
        ]);

        $deal->update($data);

        // АВТОМАТИЗАЦИЯ: Если сделка выиграна (closed_won), Лид автоматически становится Клиентом
        if ($data['stage'] === 'closed_won' && $deal->lead_id && !$deal->client_id) {
            $lead = $deal->lead;
            if ($lead) {
                // Создаем клиента
                $client = Client::create([
                    'name' => $lead->name,
                    'phone' => $lead->phone,
                    'email' => $lead->email,
                    'company' => $lead->company,
                    'lead_id' => $lead->id,
                    'assigned_to' => $lead->assigned_to,
                    'tags' => $lead->tags,
                ]);

                // Перепривязываем историю
                \App\Models\Conversation::where('lead_id', $lead->id)->update(['client_id' => $client->id, 'lead_id' => null]);
                \App\Models\Call::where('lead_id', $lead->id)->update(['client_id' => $client->id, 'lead_id' => null]);
                \App\Models\Deal::where('lead_id', $lead->id)->update(['client_id' => $client->id, 'lead_id' => null]);

                $lead->update(['status' => 'won']);
                
                // Перезагружаем сделку, чтобы она видела нового клиента
                $deal->refresh();
            }
        }

        if ($deal->client) {
            $deal->client->recalculateTotals();
        }

        $deal->load(['assignedUser', 'client', 'lead']);
        return new DealResource($deal);
    }

    public function addNote(Request $request, Deal $deal): JsonResponse
    {
        $data = $request->validate(['content' => ['required', 'string']]);

        $note = $deal->notes()->create([
            'content' => $data['content'],
            'author_id' => $request->user()->id,
        ]);

        /** @var \App\Models\User $author */
        $author = \App\Models\User::find($note->author_id);

        return response()->json([
            'id' => (string) $note->id,
            'content' => $note->content,
            'authorId' => (string) $note->author_id,
            'authorName' => $author?->name ?? '',
            'createdAt' => $note->created_at->toISOString(),
        ], 201);
    }
}
