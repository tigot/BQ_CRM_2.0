<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AIAgentResource;
use App\Models\AIAgent;
use App\Models\AIMemory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use OpenAI\Laravel\Facades\OpenAI;
use Illuminate\Support\Facades\Gate;

final class AIAgentController extends Controller
{
    public function index(): AnonymousResourceCollection
    {
        Gate::authorize('ai_agents.view');
        if (!request()->user()->hasRole(['super_admin', 'administrator']) && !request()->user()->agents_enabled) {
            abort(403, 'Доступ к AI агентам отключен администратором');
        }
        return AIAgentResource::collection(AIAgent::all());
    }

    public function store(Request $request): JsonResponse
    {
        Gate::authorize('ai_agents.create');
        if (!$request->user()->hasRole(['super_admin', 'administrator']) && !$request->user()->agents_enabled) {
            abort(403, 'Доступ к AI агентам отключен администратором');
        }
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'role' => ['required', 'string'],
            'system_prompt' => ['required', 'string'],
            'knowledge_base' => ['nullable', 'array'],
            'triggers' => ['nullable', 'array'],
            'is_active' => ['boolean'],
            'assigned_whatsapp_ids' => ['nullable', 'array'],
            'response_delay' => ['nullable', 'integer', 'min:0', 'max:30000'],
            'model' => ['nullable', 'string'],
        ]);

        $agent = AIAgent::create($data);

        return response()->json(new AIAgentResource($agent), 201);
    }

    public function show(AIAgent $agent): AIAgentResource
    {
        Gate::authorize('ai_agents.view');
        if (!request()->user()->hasRole(['super_admin', 'administrator']) && !request()->user()->agents_enabled) {
            abort(403, 'Доступ к AI агентам отключен администратором');
        }
        return new AIAgentResource($agent);
    }

    public function update(Request $request, AIAgent $agent): AIAgentResource
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string'],
            'description' => ['nullable', 'string'],
            'role' => ['sometimes', 'string'],
            'system_prompt' => ['sometimes', 'string'],
            'knowledge_base' => ['nullable', 'array'],
            'triggers' => ['nullable', 'array'],
            'is_active' => ['boolean'],
            'assigned_whatsapp_ids' => ['nullable', 'array'],
            'response_delay' => ['nullable', 'integer'],
            'model' => ['nullable', 'string'],
        ]);

        $agent->update($data);

        return new AIAgentResource($agent);
    }

    public function destroy(AIAgent $agent): JsonResponse
    {
        $agent->delete();
        return response()->json(['message' => 'Агент удалён']);
    }

    public function toggle(AIAgent $agent): JsonResponse
    {
        $agent->update(['is_active' => !$agent->is_active]);
        return response()->json([
            'is_active' => $agent->is_active,
            'message' => $agent->is_active ? 'Агент активирован' : 'Агент деактивирован',
        ]);
    }

    public function test(Request $request, AIAgent $agent): JsonResponse
    {
        $data = $request->validate([
            'message' => ['required', 'string'],
        ]);

        try {
            $systemPrompt = $agent->system_prompt;
            if ($agent->knowledge_base) {
                $systemPrompt .= "\n\nБаза знаний:\n" . json_encode($agent->knowledge_base, JSON_UNESCAPED_UNICODE);
            }

            $response = OpenAI::chat()->create([
                'model' => $agent->model,
                'messages' => [
                    ['role' => 'system', 'content' => $systemPrompt],
                    ['role' => 'user', 'content' => $data['message']],
                ],
                'max_tokens' => 500,
            ]);

            return response()->json([
                'response' => $response->choices[0]->message->content,
                'model' => $agent->model,
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    public function getKnowledge(): JsonResponse
    {
        return response()->json(AIMemory::latest()->get());
    }

    public function storeKnowledge(Request $request): JsonResponse
    {
        $data = $request->validate([
            'content' => ['required', 'string'],
            'category' => ['nullable', 'string'],
        ]);

        $memory = AIMemory::create([
            'key' => 'manual_' . time(),
            'content' => $data['content'],
            'category' => $data['category'] ?? 'general',
            'is_verified' => true,
        ]);

        return response()->json($memory, 201);
    }

    public function verifyKnowledge(int $id): JsonResponse
    {
        $memory = AIMemory::findOrFail($id);
        $memory->update(['is_verified' => true]);
        return response()->json($memory);
    }

    public function deleteKnowledge(int $id): JsonResponse
    {
        AIMemory::destroy($id);
        return response()->json(['message' => 'Факт удален']);
    }
}
