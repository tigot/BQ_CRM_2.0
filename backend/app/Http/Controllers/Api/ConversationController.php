<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ConversationResource;
use App\Http\Resources\MessageResource;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\User;
use App\Events\MessageReceived;
use App\Jobs\ProcessAIResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;

final class ConversationController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('whatsapp.view');
        $user = $request->user();
        if (!$user->hasRole(['super_admin', 'administrator']) && !$user->whatsapp_enabled) {
            abort(403, 'Доступ к WhatsApp отключен администратором');
        }

        $query = Conversation::with(['whatsappAccount', 'instagramAccount', 'client', 'lead', 'currentAgent', 'assignedManager'])
            ->when($request->status, fn($q) => $q->where('status', $request->status))
            ->when($request->handled_by, fn($q) => $q->where('handled_by', $request->handled_by))
            ->when($request->whatsapp_account_id, fn($q) => $q->where('whatsapp_account_id', $request->whatsapp_account_id))
            ->latest('last_message_at');

        return ConversationResource::collection($query->paginate(30));
    }

    public function show(Conversation $conversation): ConversationResource
    {
        Gate::authorize('whatsapp.view');
        if (!request()->user()->hasRole(['super_admin', 'administrator']) && !request()->user()->whatsapp_enabled) {
            abort(403, 'Доступ к WhatsApp отключен администратором');
        }
        $conversation->load(['whatsappAccount', 'client', 'lead', 'currentAgent', 'assignedManager']);
        return new ConversationResource($conversation);
    }

    public function store(Request $request): ConversationResource
    {
        Gate::authorize('whatsapp.view');
        $data = $request->validate([
            'client_phone' => ['required', 'string'],
        ]);

        $account = \App\Models\WhatsAppAccount::where('status', 'connected')->first();
        if (!$account) {
            $account = \App\Models\WhatsAppAccount::first();
        }

        $conversation = Conversation::firstOrCreate(
            ['client_phone' => $data['client_phone']],
            [
                'whatsapp_account_id' => $account?->id,
                'status' => 'active',
                'handled_by' => 'manager',
                'assigned_manager_id' => $request->user()->id,
                'last_message_at' => now(),
            ]
        );

        $conversation->load(['whatsappAccount', 'client', 'lead', 'currentAgent', 'assignedManager']);
        return new ConversationResource($conversation);
    }

    public function messages(Request $request, Conversation $conversation): AnonymousResourceCollection
    {
        $messages = $conversation->messages()
            ->with(['agent', 'manager'])
            ->latest('timestamp')
            ->paginate($request->per_page ?? 50);

        return MessageResource::collection($messages);
    }

    public function sendMessage(Request $request, Conversation $conversation): JsonResponse
    {
        Log::info('[Chat] sendMessage started', [
            'conversation_id' => $conversation->id,
            'user_id' => $request->user()?->id,
            'content_length' => strlen($request->content ?? '')
        ]);

        Gate::authorize('whatsapp.edit');
        $user = $request->user();
        if (!$user->hasRole(['super_admin', 'administrator']) && !$user->whatsapp_enabled) {
            abort(403, 'Доступ к WhatsApp отключен администратором');
        }

        $data = $request->validate([
            'content' => ['nullable', 'string'],
            'media_url' => ['nullable', 'string'],
            'media_type' => ['nullable', 'string'],
        ]);

        if (empty($data['content']) && empty($data['media_url'])) {
            return response()->json(['error' => 'content or media_url is required'], 422);
        }

        // Создать сообщение в БД
        $message = Message::create([
            'conversation_id' => $conversation->id,
            'content' => $data['content'] ?? '',
            'from_me' => true,
            'sender' => 'manager',
            'sender_name' => $user->name,
            'manager_id' => $user->id,
            'status' => 'sent',
            'media_url' => $data['media_url'] ?? null,
            'media_type' => $data['media_type'] ?? null,
            'timestamp' => now(),
        ]);

        Log::info('[Chat] Message created in DB', ['message_id' => $message->id]);

        // Обновить последнее сообщение
        $lastMessageText = !empty($data['content']) ? $data['content'] : 'Медиа сообщение';
        $conversation->updateLastMessage($lastMessageText);

        $sent = false;

        if ($conversation->whatsapp_account_id) {
            // WhatsApp
            $sent = app(\App\Services\WhatsAppService::class)->sendMessage(
                $conversation->whatsapp_account_id,
                $conversation->client_phone,
                $data['content'] ?? '',
                $data['media_url'] ?? null
            );
        } elseif ($conversation->instagram_account_id) {
            // Instagram
            $sent = app(\App\Services\InstagramService::class)->sendMessage(
                $conversation->instagram_account_id,
                $conversation->client_phone, // Reusing client_phone store for IG username
                $data['content'] ?? ''
            );
        }

        if ($sent) {
            $message->update(['status' => 'delivered']);
        } else {
            Log::warning('[Chat] Message send failed', [
                'conversation_id' => $conversation->id,
                'platform' => $conversation->whatsapp_account_id ? 'whatsapp' : 'instagram',
                'account_id' => $conversation->whatsapp_account_id ?? $conversation->instagram_account_id,
                'phone_or_user' => $conversation->client_phone,
            ]);
        }

        // Бродкаст
        broadcast(new MessageReceived($message->load(['agent', 'manager'])))->toOthers();

        return response()->json(new MessageResource($message->fresh()), 201);

    }

    public function assignManager(Request $request, Conversation $conversation): JsonResponse
    {
        $data = $request->validate([
            'manager_id' => ['required', 'exists:users,id'],
        ]);

        $manager = User::findOrFail($data['manager_id']);
        $conversation->handOffToManager($manager);

        return response()->json([
            'message' => "Разговор передан менеджеру {$manager->name}",
        ]);
    }

    public function handOffToAI(Request $request, Conversation $conversation): JsonResponse
    {
        $data = $request->validate([
            'agent_id' => ['nullable', 'exists:ai_agents,id'],
        ]);

        $agentId = $data['agent_id'] ?? null;
        if ($agentId) {
            $agent = \App\Models\AIAgent::findOrFail($agentId);
        } else {
            // Найти первого активного агента для данного WhatsApp аккаунта
            $account = $conversation->whatsappAccount;
            $agentIds = $account->assigned_agent_ids ?? [];
            
            $agent = \App\Models\AIAgent::whereIn('id', $agentIds)->where('is_active', true)->first();
            
            // Если для аккаунта не привязаны агенты — берем любого первого активного
            if (!$agent) {
                $agent = \App\Models\AIAgent::where('is_active', true)->first();
            }
        }

        if (!$agent) {
            return response()->json(['error' => 'Нет доступных AI агентов'], 422);
        }

        $conversation->handOffToAI($agent);

        return response()->json(['message' => "Разговор передан AI агенту {$agent->name}"]);
    }

    public function markAsRead(Conversation $conversation): JsonResponse
    {
        $conversation->markAsRead();
        return response()->json(['message' => 'Прочитано']);
    }

    public function resolve(Conversation $conversation): JsonResponse
    {
        $conversation->update(['status' => 'resolved']);
        return response()->json(['message' => 'Разговор завершён']);
    }

    public function unreadCount(Request $request): JsonResponse
    {
        $count = Conversation::where('status', 'active')
            ->sum('unread_count');
            
        return response()->json(['count' => $count]);
    }

    /**
     * Входящий вебхук от WhatsApp сервиса
     */
    public function handleIncoming(Request $request): JsonResponse
    {
        // Проверить секрет
        $incomingSecret = $request->header('X-WhatsApp-Secret');
        $expectedSecret = config('services.whatsapp.secret');

        if ($incomingSecret !== $expectedSecret) {
            Log::warning('[WhatsApp Webhook] Неверный секрет', [
                'incoming' => $incomingSecret,
                'expected' => $expectedSecret,
                'ip' => $request->ip(),
            ]);
            return response()->json(['error' => 'Unauthorized'], 401);
        }

        $data = $request->validate([
            'whatsapp_account_id' => ['required'],
            'client_phone' => ['required', 'string'],
            'client_name' => ['nullable', 'string'],
            'content' => ['required', 'string'],
            'whatsapp_msg_id' => ['nullable', 'string'],
            'timestamp' => ['nullable', 'integer'],
        ]);

        Log::info('[WhatsApp Webhook] Входящее сообщение', [
            'account_id' => $data['whatsapp_account_id'],
            'phone' => $data['client_phone'],
            'content_preview' => mb_substr($data['content'], 0, 50),
        ]);

        // Найти существующий разговор (по любому статусу)
        $conversation = Conversation::where('whatsapp_account_id', $data['whatsapp_account_id'])
            ->where('client_phone', $data['client_phone'])
            ->latest('last_message_at')
            ->first();

        if (!$conversation) {
            // Проверить, активен ли ИИ-автоответчик для этого аккаунта
            $waAccount = \App\Models\WhatsAppAccount::find($data['whatsapp_account_id']);
            $isAiActive = $waAccount && $waAccount->is_ai_active;

            // Создать новый разговор
            $conversation = Conversation::create([
                'whatsapp_account_id' => $data['whatsapp_account_id'],
                'client_phone' => $data['client_phone'],
                'client_name' => $data['client_name'],
                'status' => 'active',
                'handled_by' => $isAiActive ? 'ai' : 'manager',
            ]);
        } elseif ($conversation->status === 'resolved') {
            // Переоткрыть завершённый разговор
            $conversation->update(['status' => 'active']);
        }

        // Если диалог существует (или только что создан), но связи нет — найти/создать сущность
        if (!$conversation->lead_id && !$conversation->client_id) {
            $phoneDigits = preg_replace('/\D/', '', $conversation->client_phone);
            
            // 1. Проверяем, может это уже существующий КЛИЕНТ
            $client = \App\Models\Client::where('phone', 'like', "%{$phoneDigits}%")
                ->orWhere('phone', $conversation->client_phone)
                ->first();

            if ($client) {
                $conversation->update(['client_id' => $client->id]);
            } else {
                // 2. Ищем или создаем ЛИД
                $lead = \App\Models\Lead::where('phone', 'like', "%{$phoneDigits}%")
                    ->orWhere('phone', $conversation->client_phone)
                    ->first();

                if (!$lead) {
                    $lead = \App\Models\Lead::create([
                        'phone' => $conversation->client_phone,
                        'name' => $conversation->client_name ?: 'Новый контакт',
                        'source' => 'whatsapp',
                        'status' => 'new',
                    ]);
                }
                $conversation->update(['lead_id' => $lead->id]);
            }

            // 3. Автоматически создаем сделку для показа в воронке (если её нет)
            \App\Models\Deal::firstOrCreate(
                [
                    'lead_id' => $conversation->lead_id,
                    'client_id' => $conversation->client_id,
                    'stage' => 'first_contact'
                ],
                [
                    'title' => 'Диалог WhatsApp: ' . ($conversation->client_name ?: $conversation->client_phone),
                    'value' => 0,
                    'assigned_to' => 1 // Администратор по умолчанию
                ]
            );

            Log::info('[Entity Auto-Link] Привязка к диалогу', [
                'lead_id' => $conversation->lead_id,
                'client_id' => $conversation->client_id,
                'conversation_id' => $conversation->id,
            ]);
        }

        // 4. АВТОМАТИЗАЦИЯ СТАТУСА: Если это лид и он был 'new', ставим 'contacted'
        if ($conversation->lead_id) {
            $lead = $conversation->lead()->first();
            if ($lead && $lead->status === 'new') {
                $lead->update(['status' => 'contacted']);
            }
        }

        // Умное динамическое распределение агента
        if ($conversation->handled_by === 'ai') {
            $bestAgent = $this->findBestAgent((int)$data['whatsapp_account_id'], $data['content']);
            
            if ($bestAgent && $conversation->current_agent_id != $bestAgent->id) {
                Log::info("[AI Router] Переключение агента", [
                    'conv_id' => $conversation->id,
                    'from_agent' => $conversation->current_agent_id,
                    'to_agent' => $bestAgent->id,
                    'reason' => 'best_match_found'
                ]);
                $conversation->update(['current_agent_id' => $bestAgent->id]);
                // Сбрасываем связь чтобы fresh() в Job подтянул верного агента
                $conversation->unsetRelation('currentAgent');
            } elseif (!$conversation->current_agent_id && $bestAgent) {
                $conversation->update(['current_agent_id' => $bestAgent->id]);
            }
        }

        // Обновить имя если пришло и ещё не задано
        if (!empty($data['client_name']) && !$conversation->client_name) {
            $conversation->update(['client_name' => $data['client_name']]);
            // Также обновить имя лида и сделки
            if ($conversation->lead_id) {
                \App\Models\Lead::where('id', $conversation->lead_id)
                    ->where('name', 'Новый контакт')
                    ->update(['name' => $data['client_name']]);
                
                \App\Models\Deal::where('lead_id', $conversation->lead_id)
                    ->where('title', 'like', '%Новый контакт%')
                    ->update(['title' => 'Диалог WhatsApp: ' . $data['client_name']]);
            }
        }

        // Создать сообщение
        $message = Message::create([
            'conversation_id' => $conversation->id,
            'content' => $data['content'],
            'from_me' => false,
            'sender' => 'client',
            'whatsapp_msg_id' => $data['whatsapp_msg_id'] ?? null,
            'status' => 'read',
            'timestamp' => now(), // Используем точное время сервера в зоне Almaty
        ]);

        $conversation->increment('unread_count');
        $conversation->updateLastMessage($data['content']);

        // Бродкаст нового сообщения
        broadcast(new MessageReceived($message));

        // Если обрабатывает AI — запустить Job
        // Важно: берем уже обновленный из БД или установленный выше current_agent_id
        $isAiActiveGlobally = \App\Models\WhatsAppAccount::where('id', $conversation->whatsapp_account_id)->value('is_ai_active');

        if ($isAiActiveGlobally && $conversation->handled_by === 'ai' && $conversation->current_agent_id) {
            ProcessAIResponse::dispatch($conversation, $message)
                ->delay(now()->addMilliseconds($conversation->currentAgent?->response_delay ?? 1500));
        }

        return response()->json(['status' => 'ok']);
    }

    public function handleSync(Request $request): JsonResponse
    {
        // Проверить секрет
        $incomingSecret = $request->header('X-WhatsApp-Secret');
        $expectedSecret = config('services.whatsapp.secret');

        if ($incomingSecret !== $expectedSecret) {
            return response()->json(['error' => 'Unauthorized'], 401);
        }

        $data = $request->validate([
            'whatsapp_account_id' => ['required'],
            'client_phone' => ['required', 'string'],
            'client_name' => ['nullable', 'string'],
            'messages' => ['required', 'array'],
        ]);

        // 1. Найти или создать разговор
        $conversation = Conversation::where('whatsapp_account_id', $data['whatsapp_account_id'])
            ->where('client_phone', $data['client_phone'])
            ->first();

        if (!$conversation) {
            $conversation = Conversation::create([
                'whatsapp_account_id' => $data['whatsapp_account_id'],
                'client_phone' => $data['client_phone'],
                'client_name' => $data['client_name'],
                'status' => 'active',
                'handled_by' => 'manager', // По умолчанию для старых чатов
                'last_message_at' => now(),
            ]);
        }

        // 2. Привязка к Lead/Client (логика как в handleIncoming)
        if (!$conversation->lead_id && !$conversation->client_id) {
            $phoneDigits = preg_replace('/\D/', '', $conversation->client_phone);
            
            $client = \App\Models\Client::where('phone', 'like', "%{$phoneDigits}%")
                ->orWhere('phone', $conversation->client_phone)
                ->first();

            if ($client) {
                $conversation->update(['client_id' => $client->id]);
            } else {
                $lead = \App\Models\Lead::where('phone', 'like', "%{$phoneDigits}%")
                    ->orWhere('phone', $conversation->client_phone)
                    ->first();

                if (!$lead) {
                    $lead = \App\Models\Lead::create([
                        'phone' => $conversation->client_phone,
                        'name' => $data['client_name'] ?: ($conversation->client_name ?: 'Старый чат'),
                        'source' => 'whatsapp_sync',
                        'status' => 'contacted',
                    ]);
                }
                $conversation->update(['lead_id' => $lead->id]);
            }
        }

        // 3. Импорт сообщений
        $importedCount = 0;
        foreach ($data['messages'] as $msg) {
            // Проверка на дубликаты по whatsapp_msg_id
            $exists = Message::where('whatsapp_msg_id', $msg['whatsapp_msg_id'])->exists();
            if ($exists) continue;

            Message::create([
                'conversation_id' => $conversation->id,
                'content' => $msg['content'] ?? '',
                'from_me' => $msg['from_me'],
                'sender' => $msg['from_me'] ? 'manager' : 'client',
                'whatsapp_msg_id' => $msg['whatsapp_msg_id'],
                'status' => 'read',
                'timestamp' => \Illuminate\Support\Carbon::createFromTimestamp($msg['timestamp']),
            ]);
            $importedCount++;
        }

        // 4. Обновить last_message у диалога, если были новые сообщения
        if ($importedCount > 0) {
            $lastMsg = $conversation->messages()->latest('timestamp')->first();
            if ($lastMsg) {
                $conversation->update([
                    'last_message' => $lastMsg->content,
                    'last_message_at' => $lastMsg->timestamp,
                ]);
            }
        }

        return response()->json([
            'status' => 'ok',
            'imported' => $importedCount,
            'client' => $conversation->client_phone
        ]);
    }

    private function findBestAgent(int $accountId, string $content): ?\App\Models\AIAgent
    {
        // 0. ПРИОРИТЕТ: Главный агент аккаунта (например, Роутер)
        $account = \App\Models\WhatsAppAccount::find($accountId);
        if ($account && $account->default_agent_id) {
            $defaultAgent = \App\Models\AIAgent::where('id', $account->default_agent_id)
                ->where('is_active', true)
                ->first();
            if ($defaultAgent) {
                Log::debug("[AI Router] Выбран ГЛАВНЫЙ агент аккаунта: {$defaultAgent->name}");
                return $defaultAgent;
            }
        }

        $activeAgents = \App\Models\AIAgent::where('is_active', true)->get();
        if ($activeAgents->isEmpty()) {
            Log::warning("[AI Router] Нет вообще ни одного активного агента");
            return null;
        }

        $content = mb_strtolower($content);
        
        // 1. Приоритет триггерам (кто угодно, кто "узнал" суть проблемы)
        foreach ($activeAgents as $agent) {
            if ($agent->matchesTrigger($content)) {
                Log::debug("[AI Router] Агент '{$agent->name}' узнал триггер в сообщении");
                return $agent;
            }
        }

        // 2. Если триггеры не сработали, ищем примету к аккаунту
        foreach ($activeAgents as $agent) {
            if ($agent->handlesWhatsAppAccount($accountId)) {
                Log::debug("[AI Router] Выбран по привязке к аккаунту: {$agent->name}");
                return $agent;
            }
        }

        // 3. Последний шанс — первый активный
        Log::debug("[AI Router] Фоллбэк на первого агента: " . $activeAgents->first()->name);
        return $activeAgents->first();
    }
}
