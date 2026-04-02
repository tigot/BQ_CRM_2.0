<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\WhatsAppAccountResource;
use App\Models\WhatsAppAccount;
use App\Services\WhatsAppService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class WhatsAppAccountController extends Controller
{
    public function __construct(private readonly WhatsAppService $whatsAppService) {}

    public function index(): AnonymousResourceCollection
    {
        \Illuminate\Support\Facades\Log::info('[WhatsApp] Fetching all accounts');
        return WhatsAppAccountResource::collection(WhatsAppAccount::all());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'phone' => ['required', 'string', 'unique:whatsapp_accounts'],
            'name' => ['required', 'string'],
            'assigned_agent_ids' => ['nullable', 'array'],
        ]);

        $account = WhatsAppAccount::create($data);

        return response()->json(new WhatsAppAccountResource($account), 201);
    }

    public function show(WhatsAppAccount $whatsapp): WhatsAppAccountResource
    {
        return new WhatsAppAccountResource($whatsapp);
    }

    public function update(Request $request, WhatsAppAccount $whatsapp): WhatsAppAccountResource
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string'],
            'assigned_agent_ids' => ['nullable', 'array'],
            'is_active' => ['boolean'],
            'is_ai_active' => ['boolean'],
        ]);

        $whatsapp->update($data);

        return new WhatsAppAccountResource($whatsapp);
    }

    public function destroy(WhatsAppAccount $whatsapp): JsonResponse
    {
        // Отключить если подключён
        if ($whatsapp->isConnected()) {
            $this->whatsAppService->disconnect($whatsapp->id);
        }
        $whatsapp->delete();

        return response()->json(['message' => 'Аккаунт удалён']);
    }

    public function connect(WhatsAppAccount $whatsappAccount): JsonResponse
    {
        \Illuminate\Support\Facades\Log::info('WhatsApp connect triggered', ['account_id' => $whatsappAccount->id]);
        $result = $this->whatsAppService->initSession($whatsappAccount->id);
        \Illuminate\Support\Facades\Log::info('WhatsApp service result', ['result' => $result]);

        $whatsappAccount->update(['status' => 'connecting']);

        return response()->json([
            'message' => 'Инициализация подключения...',
            'status' => 'connecting',
        ]);
    }

    public function disconnect(WhatsAppAccount $whatsappAccount): JsonResponse
    {
        $this->whatsAppService->disconnect($whatsappAccount->id);
        $whatsappAccount->update(['status' => 'disconnected', 'qr_code' => null]);

        return response()->json(['message' => 'Отключено']);
    }

    public function getQR(WhatsAppAccount $whatsappAccount): JsonResponse
    {
        return response()->json([
            'qr_code' => $whatsappAccount->qr_code,
            'status' => $whatsappAccount->status,
        ]);
    }

    public function sync(WhatsAppAccount $whatsappAccount, Request $request): JsonResponse
    {
        $limit = (int)($request->limit ?? 100);
        $result = $this->whatsAppService->syncHistory($whatsappAccount->id, $limit);

        if ($result) {
            return response()->json(['message' => 'Синхронизация запущена']);
        }

        return response()->json(['error' => 'Не удалось запустить синхронизацию'], 500);
    }

    /**
     * Внутренний endpoint для Node.js — список ID аккаунтов для авто-восстановления
     */
    public function activeAccounts(\Illuminate\Http\Request $request): \Illuminate\Http\JsonResponse
    {
        if ($request->header('X-WhatsApp-Secret') !== config('services.whatsapp.secret')) {
            return response()->json(['error' => 'Unauthorized'], 401);
        }

        $ids = WhatsAppAccount::where('is_active', true)
            ->whereIn('status', ['connected', 'connecting', 'qr_required'])
            ->pluck('id');

        return response()->json(['accounts' => $ids]);
    }

    /**
     * Вебхук от Node.js сервиса (обновление QR / статуса)
     */
    public function statusWebhook(Request $request): JsonResponse
    {
        if ($request->header('X-WhatsApp-Secret') !== config('services.whatsapp.secret')) {
            return response()->json(['error' => 'Unauthorized'], 401);
        }

        $data = $request->validate([
            'account_id' => ['required'],
            'status' => ['required', 'in:connected,disconnected,connecting,qr_required'],
            'qr_code' => ['nullable', 'string'],
        ]);

        $account = WhatsAppAccount::findOrFail($data['account_id']);
        $account->update([
            'status' => $data['status'],
            'qr_code' => $data['qr_code'] ?? $account->qr_code,
        ]);

        // Бродкаст изменения статуса
        broadcast(new \App\Events\WhatsAppStatusChanged($account));

        return response()->json(['status' => 'ok']);
    }
}
