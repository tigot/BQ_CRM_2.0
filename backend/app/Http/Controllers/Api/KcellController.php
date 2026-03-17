<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\KcellService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

final class KcellController extends Controller
{
    private KcellService $kcellService;

    public function __construct(KcellService $kcellService)
    {
        $this->kcellService = $kcellService;
    }

    /**
     * Sync history for today or a specific period
     */
    public function syncHistory(Request $request): JsonResponse
    {
        $period = $request->input('period', 'this_week');
        $history = $this->kcellService->getHistory(['period' => $period]);

        $syncedCount = 0;
        foreach ($history as $callData) {
            try {
                $this->kcellService->updateOrCreateCall($callData);
                $syncedCount++;
            } catch (\Exception $e) {
                // Ignore single errors but log them
                \Illuminate\Support\Facades\Log::warning('Failed to sync Kcell call:', [
                    'uid' => $callData['uid'] ?? 'unknown',
                    'error' => $e->getMessage()
                ]);
            }
        }

        return response()->json([
            'message' => "Successfully synced {$syncedCount} calls for {$period}.",
            'synced_count' => $syncedCount,
        ]);
    }

    /**
     * Sync a specific call by UID (e.g., after it finished)
     */
    public function syncCall(Request $request): JsonResponse
    {
        $uid = $request->input('uid');
        if (!$uid) {
            return response()->json(['message' => 'UID is required'], 400);
        }

        $call = $this->kcellService->syncCall($uid);

        if ($call) {
            return response()->json([
                'message' => 'Call synced successfully',
                'call' => $call
            ]);
        }

        return response()->json(['message' => 'Call not found or sync failed'], 404);
    }
}
