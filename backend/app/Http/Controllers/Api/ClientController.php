<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ClientResource;
use App\Models\Client;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

final class ClientController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('clients.view');
        if (!$request->user()->hasRole(['super_admin', 'administrator']) && !$request->user()->clients_enabled) {
            abort(403, 'Доступ к базе клиентов отключен администратором');
        }
        $query = Client::with(['assignedUser', 'notes.author'])
            ->when($request->assigned_to, fn($q) => $q->where('assigned_to', $request->assigned_to))
            ->when($request->search, function ($q) use ($request) {
                $search = '%' . $request->search . '%';
                $q->where(fn($q) => $q
                    ->where('name', 'like', $search)
                    ->orWhere('phone', 'like', $search)
                    ->orWhere('company', 'like', $search)
                );
            })
            ->latest();

        return ClientResource::collection($query->paginate($request->per_page ?? 20));
    }

    public function store(Request $request): JsonResponse
    {
        Gate::authorize('clients.create');
        if (!$request->user()->hasRole(['super_admin', 'administrator']) && !$request->user()->clients_enabled) {
            abort(403, 'Доступ к базе клиентов отключен администратором');
        }
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string'],
            'email' => ['nullable', 'email'],
            'company' => ['nullable', 'string'],
            'address' => ['nullable', 'string'],
            'assigned_to' => ['nullable', 'exists:users,id'],
            'tags' => ['nullable', 'array'],
        ]);

        $client = Client::create($data);
        $client->load(['assignedUser', 'notes.author']);

        return response()->json(new ClientResource($client), 201);
    }

    public function show(Client $client): ClientResource
    {
        $client->load(['assignedUser', 'notes.author', 'deals', 'conversations', 'calls']);
        return new ClientResource($client);
    }

    public function update(Request $request, Client $client): ClientResource
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string'],
            'phone' => ['sometimes', 'string'],
            'email' => ['nullable', 'email'],
            'company' => ['nullable', 'string'],
            'address' => ['nullable', 'string'],
            'assigned_to' => ['nullable', 'exists:users,id'],
            'tags' => ['nullable', 'array'],
        ]);

        $client->update($data);
        $client->load(['assignedUser', 'notes.author']);

        return new ClientResource($client);
    }

    public function destroy(Client $client): JsonResponse
    {
        $client->delete();
        return response()->json(['message' => 'Клиент удалён']);
    }

    public function addNote(Request $request, Client $client): JsonResponse
    {
        $data = $request->validate(['content' => ['required', 'string']]);

        $note = $client->notes()->create([
            'content' => $data['content'],
            'author_id' => $request->user()->id,
        ]);

        if (!$note) {
            return response()->json(['message' => 'Failed to create note'], 500);
        }

        $author = \App\Models\User::find($note->author_id);

        return response()->json([
            'id' => (string) $note->id,
            'content' => $note->content,
            'authorId' => (string) $note->author_id,
            'authorName' => $author instanceof \App\Models\User ? $author->name : 'Система',
            'createdAt' => $note->created_at ? $note->created_at->toISOString() : now()->toISOString(),
        ], 201);
    }
}
