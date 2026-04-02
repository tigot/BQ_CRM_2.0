<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\InstagramAccount;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use App\Models\Conversation;
use App\Models\Message;
use Illuminate\Support\Facades\Log;
use App\Events\MessageReceived;

final class InstagramController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(InstagramAccount::all());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'username' => 'required|string|unique:instagram_accounts',
            'password' => 'required|string',
            'name' => 'nullable|string',
        ]);

        $account = InstagramAccount::create($data);
        return response()->json($account, 201);
    }

    public function update(Request $request, InstagramAccount $instagram): JsonResponse
    {
        $data = $request->validate([
            'name' => 'nullable|string',
            'is_active' => 'boolean',
            'is_ai_active' => 'boolean',
            'password' => 'nullable|string',
        ]);

        $instagram->update($data);
        return response()->json($instagram);
    }

    public function destroy(InstagramAccount $instagram): JsonResponse
    {
        $instagram->delete();
        return response()->json(['message' => 'Deleted']);
    }

    public function connect(InstagramAccount $instagram): JsonResponse
    {
        // Tell Node.js service to connect
        try {
            set_time_limit(120); // Увеличиваем лимит времени выполнения скрипта до 120 секунд
            
            $response = Http::timeout(120)->post(config('services.instagram.url', 'http://localhost:3002') . "/sessions", [
                'accountId' => (string) $instagram->id,
                'username' => $instagram->username,
                'password' => $instagram->password,
            ]);

            if ($response->successful()) {
                $instagram->update(['status' => 'connecting']);
                return response()->json(['message' => 'Connecting...']);
            }
            
            return response()->json(['error' => 'Integration service returned error: ' . $response->body()], 400);
        } catch (\Exception $e) {
            return response()->json(['error' => 'Instagram Service (Node.js) is down: ' . $e->getMessage()], 503);
        }
    }

    public function webhookStatus(Request $request): JsonResponse
    {
        $data = $request->validate([
            'account_id' => 'required',
            'status' => 'required|string',
        ]);
        $acc = InstagramAccount::find($data['account_id']);
        if ($acc) {
            $acc->update(['status' => $data['status']]);
        }
        return response()->json(['status' => 'ok']);
    }

    public function webhookMessage(Request $request): JsonResponse
    {
        $data = $request->validate([
            'instagram_account_id' => ['required'],
            'client_username' => ['required', 'string'],
            'client_name' => ['nullable', 'string'],
            'content' => ['required', 'string'],
            'ig_msg_id' => ['nullable', 'string'],
            'timestamp' => ['nullable', 'integer'],
        ]);

        Log::info('[Instagram Webhook] Входящее сообщение', [
            'account_id' => $data['instagram_account_id'],
            'username' => $data['client_username'],
            'content' => mb_substr($data['content'], 0, 50),
        ]);

        $conversation = Conversation::where('instagram_account_id', $data['instagram_account_id'])
            ->where('client_phone', $data['client_username']) // Reusing client_phone to store username for simplicity
            ->latest('last_message_at')
            ->first();

        if (!$conversation) {
            $igAccount = \App\Models\InstagramAccount::find($data['instagram_account_id']);
            $isAiActive = $igAccount && $igAccount->is_ai_active;

            $conversation = Conversation::create([
                'instagram_account_id' => $data['instagram_account_id'],
                'client_phone' => $data['client_username'],
                'client_name' => $data['client_name'],
                'status' => 'active',
                'handled_by' => $isAiActive ? 'ai' : 'manager',
            ]);
        } elseif ($conversation->status === 'resolved') {
            $conversation->update(['status' => 'active']);
        }

        $message = Message::create([
            'conversation_id' => $conversation->id,
            'content' => $data['content'],
            'from_me' => false,
            'sender' => 'client',
            'whatsapp_msg_id' => $data['ig_msg_id'] ?? null, // Reusing internal id store
            'status' => 'read',
            'timestamp' => now(),
        ]);

        $conversation->increment('unread_count');
        $conversation->updateLastMessage($data['content']);

        broadcast(new MessageReceived($message));

        return response()->json(['status' => 'ok']);
    }
}
