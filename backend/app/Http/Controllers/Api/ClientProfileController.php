<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Lead;
use App\Models\Call;
use App\Models\Conversation;
use App\Models\Deal;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

final class ClientProfileController extends Controller
{
    public function getProfile(Request $request): JsonResponse
    {
        $phone = $request->query('phone');
        $id = $request->query('id');
        $type = $request->query('type', 'client'); // 'client' or 'lead'

        $entity = null;
        Log::debug('ClientProfile: Input', ['phone' => $phone, 'id' => $id, 'type' => $type]);

        if ($id) {
            $entity = ($type === 'client') ? Client::find($id) : Lead::find($id);
        } elseif ($phone) {
            $phoneArr = preg_replace('/\D/', '', $phone);
            // Try client first
            $entity = Client::get()->first(fn($c) => preg_replace('/\D/', '', $c->phone) === $phoneArr);
            if (!$entity) {
                $entity = Lead::get()->first(fn($l) => preg_replace('/\D/', '', $l->phone) === $phoneArr);
                $type = 'lead';
            } else {
                $type = 'client';
            }
        }

        if (!$entity) {
            // Try searching in conversations as a last resort
            $phoneArr = preg_replace('/\D/', '', $phone);
            $conv = Conversation::get()->first(fn($c) => preg_replace('/\D/', '', $c->client_phone) === $phoneArr);
            
            if ($conv) {
                $type = 'lead';
                $entity = (object)[
                    'id' => null,
                    'name' => $conv->client_name ?? 'Новый контакт',
                    'phone' => $conv->client_phone,
                    'source' => 'whatsapp',
                    'status' => 'new',
                    'created_at' => $conv->created_at,
                    'updated_at' => $conv->updated_at,
                    'tags' => []
                ];
            }
        }

        Log::debug('Profile: search result', ['found' => !!$entity]);
        if (!$entity) {
            return response()->json(['error' => 'Not found'], 404);
        }

        $phone = $entity->phone;
        $phoneClean = preg_replace('/\D/', '', $phone);

        $phoneTrimmed = ltrim($phoneClean, '78');
        $phonePattern = '%' . $phoneTrimmed;

        // Aggregate history
        $calls = Call::where('phone', 'like', $phonePattern)
            ->with('manager')
            ->latest('started_at')
            ->get();

        $conversations = Conversation::where('client_phone', 'like', $phonePattern)
            ->with(['messages' => fn($q) => $q->latest('timestamp')->limit(10)])
            ->get();

        $deals = Deal::query()
            ->when($type === 'client' && $entity->id, fn($q) => $q->where('client_id', $entity->id))
            ->when($type === 'lead' && $entity->id, fn($q) => $q->where('lead_id', $entity->id))
            ->latest()
            ->get();

        Log::debug('ClientProfile: Results', [
            'entity_id' => $entity->id ?? 'virtual',
            'calls_count' => $calls->count(),
            'conv_count' => $conversations->count(),
            'deals_count' => $deals->count()
        ]);

        return response()->json([
            'type' => $type,
            'info' => $entity,
            'calls' => $calls,
            'conversations' => $conversations,
            'deals' => $deals,
            'stats' => [
                'total_deals_value' => $deals->sum('value'),
                'total_calls' => $calls->count(),
                'last_contact' => $calls->first()?->started_at ?? $entity->updated_at,
            ]
        ]);
    }
}
