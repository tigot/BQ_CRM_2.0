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
            'knowledge_base' => ['nullable', 'string'], // Было array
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
            'knowledge_base' => ['nullable', 'string'], // Было array, теперь string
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
            $systemPrompt = $this->prepareSystemPrompt($agent);
            $model = $agent->model ?: 'gemini-2.5-flash';

            if (str_contains(strtolower((string)$model), 'gemini')) {
                $response = $this->getGeminiResponse($model, $systemPrompt, $data['message']);
            } else {
                $openAIRes = OpenAI::chat()->create([
                    'model' => $model,
                    'messages' => [
                        ['role' => 'system', 'content' => $systemPrompt],
                        ['role' => 'user', 'content' => $data['message']],
                    ],
                    'max_tokens' => 500,
                ]);
                $response = $openAIRes->choices[0]->message->content;
            }

            return response()->json([
                'response' => $response,
                'model' => $model,
            ]);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    private function prepareSystemPrompt(AIAgent $agent): string
    {
        $prompt = "### КОНТЕКСТ СИСТЕМЫ\n";
        $prompt .= "ТВОЯ РОЛЬ: **{$agent->name}**\n";
        $prompt .= "ТВОЯ СПЕЦИАЛИЗАЦИЯ: " . ($agent->description ?: 'Общие вопросы') . "\n\n";
        $prompt .= "### ГЛАВНЫЕ ПРАВИЛА ОБЩЕНИЯ:\n";
        $prompt .= "1. БУДЬ ЧЕЛОВЕКОМ: Общайся как живой менеджер.\n";
        $prompt .= "2. СТИЛЬ: Дружелюбно, профессионально, кратко.\n\n";

        if ($agent->knowledge_base) {
            $kb = is_array($agent->knowledge_base) ? json_encode($agent->knowledge_base, JSON_UNESCAPED_UNICODE) : $agent->knowledge_base;
            $prompt .= "### БАЗА ЗНАНИЙ:\n" . $kb . "\n\n";
        }

        // Подключаем динамическую память ( AIMemory )
        $memories = AIMemory::where('is_verified', true)->get();
        if ($memories->isNotEmpty()) {
            $prompt .= "### ДОПОЛНИТЕЛЬНЫЕ ФАКТЫ:\n";
            foreach ($memories as $m) {
                $prompt .= "- {$m->content}\n";
            }
            $prompt .= "\n";
        }

        $prompt .= "### ИНСТРУКЦИИ:\n" . $agent->system_prompt;

        return $prompt;
    }

    private function getGeminiResponse(string $model, string $systemPrompt, string $userMessage): string
    {
        $apiKey = config('services.google_gemini.api_key');
        $url = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$apiKey}";

        $payload = [
            'contents' => [
                ['role' => 'user', 'parts' => [['text' => $userMessage]]]
            ],
            'system_instruction' => [
                'parts' => [['text' => $systemPrompt]]
            ],
            'generationConfig' => [
                'temperature' => 0.7,
                'maxOutputTokens' => 500,
            ],
        ];

        $response = \Illuminate\Support\Facades\Http::acceptJson()
            ->withoutVerifying()
            ->post($url, $payload);

        if (!$response->successful()) {
            throw new \Exception("Gemini API error: " . $response->body());
        }

        $json = $response->json();
        return trim($json['candidates'][0]['content']['parts'][0]['text'] ?? 'Нет ответа от Gemini');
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
