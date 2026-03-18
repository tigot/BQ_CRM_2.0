<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CallResource;
use App\Models\Call;
use App\Models\Client;
use App\Models\Lead;
use App\Events\IncomingCall;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

final class CallController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        Gate::authorize('calls.view');
        $query = Call::with(['client', 'lead', 'manager'])
            ->when($request->direction, fn($q) => $q->where('direction', $request->direction))
            ->when($request->status, fn($q) => $q->where('status', $request->status))
            ->when($request->start_date, fn($q) => $q->whereDate('started_at', '>=', $request->start_date))
            ->when($request->end_date, fn($q) => $q->whereDate('started_at', '<=', $request->end_date))
            ->when($request->search, function($q) use ($request) {
                $search = $request->search;
                return $q->where(function($sq) use ($search) {
                    $sq->where('phone', 'like', "%{$search}%")
                       ->orWhere('client_name', 'like', "%{$search}%");
                });
            })
            ->latest('started_at');

        return CallResource::collection($query->paginate($request->limit ?? 50));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'phone' => ['required', 'string'],
            'client_id' => ['nullable', 'exists:clients,id'],
            'client_name' => ['nullable', 'string'],
            'lead_id' => ['nullable', 'exists:leads,id'],
            'direction' => ['required', 'in:inbound,outbound'],
            'status' => ['required', 'in:ringing,active,ended,missed,rejected'],
            'duration' => ['nullable', 'integer'],
            'notes' => ['nullable', 'string'],
            'sip_call_id' => ['nullable', 'string'],
        ]);

        $data['manager_id'] = $request->user()->id;
        $data['started_at'] = now();

        $phoneDigits = preg_replace('/\D/', '', $data['phone']);
        
        // 1. Поиск или создание контакта
        if (empty($data['client_id']) && empty($data['lead_id'])) {
            $client = Client::where('phone', 'like', "%{$phoneDigits}%")->first();
            
            if ($client) {
                $data['client_id'] = $client->id;
                $data['client_name'] = $client->name;
            } else {
                $lead = Lead::where('phone', 'like', "%{$phoneDigits}%")->first();
                if (!$lead && $data['direction'] === 'inbound') {
                    // Создаем нового лида для неизвестного входящего номера
                    $lead = Lead::create([
                        'phone' => $data['phone'],
                        'name' => 'Новый лид (звонок)',
                        'source' => 'phone',
                        'status' => 'new',
                        'assigned_to' => $request->user()->id,
                    ]);
                }
                
                if ($lead) {
                    $data['lead_id'] = $lead->id;
                    $data['client_name'] = $lead->name;
                }
            }
        }

        // 2. Создание звонка
        $call = Call::create($data);

        // 3. Автоматизация сделки (только если есть лид или клиент)
        $targetLeadId = $data['lead_id'] ?? null;
        $targetClientId = $data['client_id'] ?? null;

        if ($targetLeadId || $targetClientId) {
            // Проверяем, есть ли сделка на сегодня
            $hasDealToday = \App\Models\Deal::where(function($q) use ($targetLeadId, $targetClientId) {
                    if ($targetLeadId) $q->where('lead_id', $targetLeadId);
                    if ($targetClientId) $q->orWhere('client_id', $targetClientId);
                })
                ->whereDate('created_at', now()->toDateString())
                ->exists();

            if (!$hasDealToday) {
                \App\Models\Deal::create([
                    'title' => 'Звонок: ' . ($data['client_name'] ?? $data['phone']),
                    'lead_id' => $targetLeadId,
                    'client_id' => $targetClientId,
                    'stage' => 'first_contact',
                    'value' => 0,
                    'assigned_to' => $request->user()->id,
                ]);
            }

            // Обновляем статус лида
            if ($targetLeadId) {
                $lead = Lead::find($targetLeadId);
                if ($lead && $lead->status === 'new') {
                    $lead->update(['status' => 'contacted']);
                }
            }
        }

        $call->load(['client', 'lead', 'manager']);

        return response()->json(new CallResource($call), 201);
    }

    public function show(Call $call): CallResource
    {
        $call->load(['client', 'lead', 'manager']);
        return new CallResource($call);
    }

    public function update(Request $request, Call $call): CallResource
    {
        $data = $request->validate([
            'status' => ['sometimes', 'in:ringing,active,ended,missed,rejected'],
            'duration' => ['nullable', 'integer'],
            'notes' => ['nullable', 'string'],
            'ended_at' => ['nullable', 'date'],
        ]);

        $call->update($data);
        $call->load(['client', 'lead', 'manager']);

        return new CallResource($call);
    }

    /**
     * SIP входящий звонок (вебхук от SIP провайдера)
     */
    public function incoming(Request $request): JsonResponse
    {
        $secret = $request->header('X-SIP-Secret');
        if ($secret !== config('services.sip.webhook_secret')) {
            return response()->json(['error' => 'Unauthorized'], 401);
        }

        $data = $request->validate([
            'phone' => ['required', 'string'],
            'manager_id' => ['required', 'exists:users,id'],
            'sip_call_id' => ['nullable', 'string'],
        ]);

        // Найти клиента или лида по номеру
        $phoneDigits = preg_replace('/\D/', '', $data['phone']);
        
        $client = Client::where('phone', 'like', "%{$phoneDigits}%")
            ->orWhere('phone', $data['phone'])
            ->first();

        $lead = null;
        if (!$client) {
            $lead = Lead::where('phone', 'like', "%{$phoneDigits}%")
                ->orWhere('phone', $data['phone'])
                ->first();
            
            // Если нет ни клиента, ни лида — создаем нового лида
            if (!$lead) {
                $lead = Lead::create([
                    'phone' => $data['phone'],
                    'name' => 'Новый звонок: ' . $data['phone'],
                    'source' => 'phone',
                    'status' => 'new',
                    'assigned_to' => $data['manager_id']
                ]);
            }
        }

        $call = Call::create([
            'phone' => $data['phone'],
            'client_id' => $client?->id,
            'client_name' => $client?->name ?? $lead?->name,
            'lead_id' => $lead?->id,
            'direction' => 'inbound',
            'status' => 'ringing',
            'manager_id' => $data['manager_id'],
            'sip_call_id' => $data['sip_call_id'] ?? null,
            'started_at' => now(),
        ]);

        // Авто-сделка (если это лид)
        if ($lead) {
            // АВТОМАТИЗАЦИЯ: Если это лид и он был 'new', ставим 'contacted'
            if ($lead->status === 'new') {
                $lead->update(['status' => 'contacted']);
            }

            \App\Models\Deal::firstOrCreate(
                ['lead_id' => $lead->id, 'stage' => 'first_contact'],
                [
                    'title' => 'Звонок: ' . ($lead->name),
                    'value' => 0,
                    'assigned_to' => $data['manager_id']
                ]
            );
        }

        $call->load(['client', 'lead', 'manager']);

        // Бродкаст звонка менеджеру
        broadcast(new IncomingCall($call));

        return response()->json(['status' => 'ok', 'call_id' => $call->id]);
    }
}
