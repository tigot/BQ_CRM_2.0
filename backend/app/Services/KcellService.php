<?php

declare(strict_types=1);

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use App\Models\Call;
use App\Models\User;
use Carbon\Carbon;

final class KcellService
{
    private string $baseUrl;
    private string $apiKey;

    public function __construct()
    {
        $this->baseUrl = config('services.kcell.url', 'https://balqaragai.vpbx.kcell.kz/crmapi/v1');
        $this->apiKey = config('services.kcell.key', 'cc9e7e86-abc6-4469-a2f4-df3baed8937d');
    }

    /**
     * Get call history from Kcell VATS
     */
    public function getHistory(array $params = []): array
    {
        try {
            // Default params as per user request
            $defaultParams = [
                'period' => 'this_week',
                'type' => 'all',
                'limit' => 100,
            ];

            $queryParams = array_merge($defaultParams, $params);

            // Time rules from documentation
            if (!isset($queryParams['period']) && !isset($queryParams['start']) && !isset($queryParams['end'])) {
                $queryParams['period'] = 'today';
            }

            $queryParams = array_filter($queryParams, fn($v) => !is_null($v) && $v !== '');

            $response = Http::withoutVerifying()
                ->withHeaders([
                    'X-API-KEY' => $this->apiKey,
                ])->get("{$this->baseUrl}/history/json", $queryParams);

            // Log attempt (masking some key chars)
            Log::info('Kcell API Request:', [
                'url' => str_replace($this->apiKey, '***', (string) $response->effectiveUri()),
                'status' => $response->status(),
                'params' => array_keys($queryParams),
            ]);

            if ($response->successful()) {
                $body = $response->body();
                if ($body === 'null' || empty($body)) {
                    return [];
                }

                $data = $response->json();
                if (is_array($data)) {
                    return $data;
                }
                
                return [];
            }

            Log::error('Kcell API History Error:', [
                'status' => $response->status(),
                'body' => $response->body(),
            ]);

            return [];
        } catch (\Exception $e) {
            Log::error('Kcell Service Exception:', ['message' => $e->getMessage()]);
            return [];
        }
    }

    /**
     * Sync single call by UID
     */
    public function syncCall(string $uid): ?Call
    {
        $history = $this->getHistory(['uid' => $uid]);
        
        if (empty($history)) {
            return null;
        }

        $kcellCall = $history[0] ?? null;
        if (!$kcellCall) {
            return null;
        }

        return $this->updateOrCreateCall($kcellCall);
    }

    /**
     * Update or create a call record from Kcell data
     */
    public function updateOrCreateCall(array $data): Call
    {
        $statusMap = [
            'success' => 'ended',
            'missed' => 'missed',
            'noanswer' => 'rejected',
        ];

        $directionMap = [
            'in' => 'inbound',
            'out' => 'outbound',
        ];

        // Find manager by Kcell login if possible, or use current user logic
        $manager = User::where('email', ($data['user'] ?? '') . '@balqaragai.vpbx.kcell.kz')
            ->orWhere('email', $data['user'] ?? '')
            ->first();

        $callData = [
            'phone' => $data['client'] ?? 'Unknown',
            'direction' => $directionMap[$data['type'] ?? 'in'] ?? 'inbound',
            'status' => $statusMap[$data['status'] ?? ''] ?? 'ended',
            'duration' => (int) ($data['duration'] ?? 0),
            'recording_url' => $data['record'] ?? null,
            'started_at' => Carbon::parse($data['start'] ?? now()),
            'sip_call_id' => $data['uid'] ?? null,
            'manager_id' => $manager?->id ?? 1, // Fallback to first user for system-synced calls
            'client_name' => $data['client_name'] ?? null,
        ];

        $call = Call::updateOrCreate(
            ['sip_call_id' => $data['uid']],
            $callData
        );

        // Try to associate with client/lead
        $this->associateCallWithEntities($call);

        return $call;
    }

    /**
     * Smart sync: fetch from last known call time to now
     */
    public function syncRecentCalls(array $params = []): int
    {
        if (!isset($params['period']) && !isset($params['start'])) {
            $lastCall = Call::whereNotNull('sip_call_id')->latest('started_at')->first();
            if ($lastCall) {
                // Kcell format: YYYYmmddTHHMMSSZ
                $params['start'] = $lastCall->started_at->format('Ymd\THis\Z');
            } else {
                $params['period'] = 'this_month'; // Deep sync if empty DB
            }
        }

        $history = $this->getHistory($params);
        $syncedCount = 0;

        foreach ($history as $callData) {
            try {
                $this->updateOrCreateCall($callData);
                $syncedCount++;
            } catch (\Exception $e) {
                Log::warning('Failed to sync Kcell call during smart sync:', [
                    'uid' => $callData['uid'] ?? 'unknown',
                    'error' => $e->getMessage()
                ]);
            }
        }

        return $syncedCount;
    }

    private function associateCallWithEntities(Call $call): void
    {
        $phone = $call->phone;
        if (!$phone || $phone === 'Unknown') return;

        $phoneArr = preg_replace('/\D/', '', $phone);
        
        // Find client
        $client = \App\Models\Client::get()->first(fn($c) => preg_replace('/\D/', '', $c->phone) === $phoneArr);
        if ($client) {
            $call->update(['client_id' => $client->id, 'client_name' => $client->name]);
            return;
        }

        // Find lead
        $lead = \App\Models\Lead::get()->first(fn($l) => preg_replace('/\D/', '', $l->phone) === $phoneArr);
        if ($lead) {
            $call->update(['lead_id' => $lead->id, 'client_name' => $lead->name]);
        }
    }
}
