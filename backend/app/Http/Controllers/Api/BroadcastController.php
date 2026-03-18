<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Broadcast;
use App\Models\BroadcastRecipient;
use App\Jobs\ProcessBroadcastRecipient;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class BroadcastController extends Controller
{
    public function index(): JsonResponse
    {
        Gate::authorize('broadcast.view');
        if (!request()->user()->hasRole(['super_admin', 'administrator']) && !request()->user()->broadcast_enabled) {
            abort(403, 'Доступ к рассылкам отключен администратором');
        }

        $broadcasts = Broadcast::with('whatsappAccount')
            ->latest()
            ->get()
            ->map(fn($b) => array_merge($b->toArray(), ['stats' => $b->stats()]));

        return response()->json(['data' => $broadcasts]);
    }

    public function store(Request $request): JsonResponse
    {
        Gate::authorize('broadcast.create');
        if (!$request->user()->hasRole(['super_admin', 'administrator']) && !$request->user()->broadcast_enabled) {
            abort(403, 'Доступ к рассылкам отключен администратором');
        }

        $data = $request->validate([
            'name' => ['required', 'string'],
            'message' => ['required', 'string'],
            'min_interval' => ['required', 'integer', 'min:1'],
            'max_interval' => ['required', 'integer', 'min:1'],
            'whatsapp_account_id' => ['required', 'exists:whatsapp_accounts,id'],
            'phones' => ['required', 'array'],
            'phones.*' => ['required', 'string'],
        ]);

        $broadcast = Broadcast::create([
            'name' => $data['name'],
            'message' => $data['message'],
            'min_interval' => $data['min_interval'],
            'max_interval' => $data['max_interval'],
            'whatsapp_account_id' => $data['whatsapp_account_id'],
            'status' => 'draft',
        ]);

        foreach ($data['phones'] as $phone) {
            BroadcastRecipient::create([
                'broadcast_id' => $broadcast->id,
                'phone' => $phone,
                'status' => 'pending',
            ]);
        }

        return response()->json(['data' => $broadcast->load('recipients')], 201);
    }

    public function start(Broadcast $broadcast): JsonResponse
    {
        Gate::authorize('broadcast.edit');
        if (!request()->user()->hasRole(['super_admin', 'administrator']) && !request()->user()->broadcast_enabled) {
            abort(403, 'Доступ к рассылкам отключен администратором');
        }

        if ($broadcast->status === 'completed') {
            return response()->json(['message' => 'Рассылка уже завершена'], 400);
        }

        $broadcast->update(['status' => 'processing']);

        $next = $broadcast->recipients()
            ->where('status', 'pending')
            ->first();

        if ($next) {
            ProcessBroadcastRecipient::dispatch($next);
        }

        return response()->json(['message' => 'Рассылка запущена', 'status' => 'processing']);
    }

    public function pause(Broadcast $broadcast): JsonResponse
    {
        $broadcast->update(['status' => 'paused']);
        return response()->json(['message' => 'Рассылка приостановлена', 'status' => 'paused']);
    }

    public function show(Broadcast $broadcast): JsonResponse
    {
        Gate::authorize('broadcast.view');
        if (!request()->user()->hasRole(['super_admin', 'administrator']) && !request()->user()->broadcast_enabled) {
            abort(403, 'Доступ к рассылкам отключен администратором');
        }

        return response()->json([
            'data' => array_merge(
                $broadcast->load(['recipients', 'whatsappAccount'])->toArray(),
                ['stats' => $broadcast->stats()]
            )
        ]);
    }

    public function destroy(Broadcast $broadcast): JsonResponse
    {
        $broadcast->delete();
        return response()->json(['message' => 'Рассылка удалена']);
    }
}
