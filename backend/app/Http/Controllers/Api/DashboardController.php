<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Deal;
use App\Models\Lead;
use App\Models\Client;
use App\Models\Conversation;
use App\Models\Call;
use App\Models\Message;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class DashboardController extends Controller
{
    public function stats(): JsonResponse
    {
        \Illuminate\Support\Facades\Gate::authorize('dashboard.view');
        $now = now();
        $startOfMonth = $now->copy()->startOfMonth();
        $startOfDay = $now->copy()->startOfDay();

        $totalLeads = Lead::count();
        $newLeadsToday = Lead::where('created_at', '>=', $startOfDay)->count();
        $totalClients = Client::count();

        $activeDeals = Deal::active()->get();
        $wonDealsMonth = Deal::where('stage', 'closed_won')
            ->where('updated_at', '>=', $startOfMonth)
            ->get();

        $totalLeadsForRate = Lead::where('created_at', '>=', $startOfMonth)->count();
        $convertedLeads = Lead::where('status', 'won')
            ->where('updated_at', '>=', $startOfMonth)
            ->count();

        return response()->json([
            'totalLeads' => $totalLeads,
            'newLeadsToday' => $newLeadsToday,
            'totalClients' => $totalClients,
            'activeDeals' => $activeDeals->count(),
            'totalDealValue' => $activeDeals->sum('value'),
            'wonDealsThisMonth' => $wonDealsMonth->count(),
            'wonValueThisMonth' => $wonDealsMonth->sum('value'),
            'conversionRate' => $totalLeadsForRate > 0
                ? round(($convertedLeads / $totalLeadsForRate) * 100)
                : 0,
            'activeConversations' => Conversation::where('status', 'active')->count(),
            'aiHandledChats' => Conversation::where('handled_by', 'ai')->count(),
            'callsToday' => Call::where('started_at', '>=', $startOfDay)->count(),
        ]);
    }

    public function activities(): JsonResponse
    {
        \Illuminate\Support\Facades\Gate::authorize('analytics.view');
        // Используем Spatie activity log
        $activities = \Spatie\Activitylog\Models\Activity::with('causer')
            ->latest()
            ->limit(20)
            ->get()
            ->map(fn($a) => [
                'id' => (string) $a->id,
                'type' => $a->event,
                'description' => $a->description,
                'entityId' => (string) ($a->subject_id ?? ''),
                'entityType' => $a->subject_type ? class_basename($a->subject_type) : '',
                'userId' => (string) ($a->causer_id ?? 'system'),
                'userName' => $a->causer?->name ?? 'Система',
                'createdAt' => $a->created_at->toISOString(),
            ]);

        return response()->json($activities);
    }
}
