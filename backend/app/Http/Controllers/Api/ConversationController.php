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
use Illuminate\Support\Facades\Log;

final class ConversationController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Conversation::with(['whatsappAccount', 'client', 'lead', 'currentAgent', 'assignedManager'])
            ->when($request->status, fn($q) => $q->where('status', $request->status))
            ->when($request->handled_by, fn($q) => $q->where('handled_by', $request->handled_by))
            ->when($request->whatsapp_account_id, fn($q) => $q->where('whatsapp_account_id', $request->whatsapp_account_id))
            ->latest('last_message_at');

        return ConversationResource::collection($query->paginate(30));
    }

    public function show(Conversation $conversation): ConversationResource
    {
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
        $data = $request->validate([
            'content' => ['required', 'string'],
        ]);

        $user = $request->user();

        // Создать сообщение в БД
        $message = Message::create([
            'conversation_id' => $conversation->id,
            'content' => $data['content'],
            'from_me' => true,
            'sender' => 'manager',
            'sender_name' => $user->name,
            'manager_id' => $user->id,
            'status' => 'sent',
            'timestamp' => now(),
        ]);

        // Обновить последнее сообщение
        $conversation->updateLastMessage($data['content']);

        // Отправить через WhatsApp сервис СИНХРОННО (без очереди)
        $sent = app(\App\Services\WhatsAppService::class)->sendMessage(
            $conversation->whatsapp_account_id,
            $conversation->client_phone,
            $data['content']
        );

        if ($sent) {
            $message->update(['status' => 'delivered']);
        } else {
            Log::warning('[Chat] WhatsApp send failed', [
                'conversation_id' => $conversation->id,
                'account_id' => $conversation->whatsapp_account_id,
                'phone' => $conversation->client_phone,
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
            // Создать новый разговор
            $conversation = Conversation::create([
                'whatsapp_account_id' => $data['whatsapp_account_id'],
                'client_phone' => $data['client_phone'],
                'client_name' => $data['client_name'],
                'status' => 'active',
                'handled_by' => 'ai',
            ]);
        } elseif ($conversation->status === 'resolved') {
            // Переоткрыть завершённый разговор
            $conversation->update(['status' => 'active']);
        }

        // Обновить имя если пришло и ещё не задано
        if (!empty($data['client_name']) && !$conversation->client_name) {
            $conversation->update(['client_name' => $data['client_name']]);
        }

        // Создать сообщение
        $message = Message::create([
            'conversation_id' => $conversation->id,
            'content' => $data['content'],
            'from_me' => false,
            'sender' => 'client',
            'whatsapp_msg_id' => $data['whatsapp_msg_id'] ?? null,
            'status' => 'read',
            'timestamp' => isset($data['timestamp']) ? \Carbon\Carbon::createFromTimestamp($data['timestamp']) : now(),
        ]);

        $conversation->increment('unread_count');
        $conversation->updateLastMessage($data['content']);

        // Бродкаст нового сообщения
        broadcast(new MessageReceived($message));

        // Если обрабатывает AI — запустить Job
        if ($conversation->handled_by === 'ai' && $conversation->current_agent_id) {
            ProcessAIResponse::dispatch($conversation, $message)
                ->delay(now()->addMilliseconds($conversation->currentAgent?->response_delay ?? 1500));
        }

        return response()->json(['status' => 'ok']);
    }
}
