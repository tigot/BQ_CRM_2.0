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
                'period' => 'today',
                'type' => 'all',
                'limit' => 100,
            ];

            $queryParams = array_merge($defaultParams, $params);

            $response = Http::withHeaders([
                'X-CRM-Key' => $this->apiKey, // Based on common VATS implementations, might need adjustment
            ])->get("{$this->baseUrl}/history/json", $queryParams);

            if ($response->successful()) {
                return $response->json();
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
            'success' => 'completed',
            'missed' => 'missed',
            'noanswer' => 'no_answer',
        ];

        $directionMap = [
            'in' => 'inbound',
            'out' => 'outbound',
        ];

        // Find manager by Kcell login if possible, or use current user logic
        $manager = User::where('email', $data['user'] . '@balqaragai.vpbx.kcell.kz')
            ->orWhere('email', $data['user'])
            ->first();

        $callData = [
            'phone' => $data['client'],
            'direction' => $directionMap[$data['type']] ?? 'inbound',
            'status' => $statusMap[$data['status']] ?? 'completed',
            'duration' => (int) $data['duration'],
            'recording_url' => $data['record'] ?? null,
            'started_at' => Carbon::parse($data['start']),
            'sip_call_id' => $data['uid'],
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

    private function associateCallWithEntities(Call $call): void
    {
        // Simple association logic (could be moved to an Observer or common trait)
        $phone = $call->phone;
        
        // Find client
        $client = \App\Models\Client::where('phone', 'like', "%{$phone}%")->first();
        if ($client) {
            $call->update(['client_id' => $client->id, 'client_name' => $client->name]);
            return;
        }

        // Find lead
        $lead = \App\Models\Lead::where('phone', 'like', "%{$phone}%")->first();
        if ($lead) {
            $call->update(['lead_id' => $lead->id, 'client_name' => $lead->name]);
        }
    }
}
