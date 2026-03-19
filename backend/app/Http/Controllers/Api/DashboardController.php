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
        \Illuminate\Support\Facades\Gate::authorize('dashboard.view');
        
        $activities = collect();

        // Последние Лиды
        $leads = Lead::latest()->take(10)->get();
        foreach ($leads as $lead) {
            $activities->push([
                'id' => 'lead_' . $lead->id,
                'type' => 'lead_created',
                'description' => "Новый лид: {$lead->name}",
                'userName' => 'Система',
                'createdAt' => $lead->created_at->toISOString(),
            ]);
        }

        // Последние Сделки
        $deals = Deal::with('assignedUser')->orderBy('updated_at', 'desc')->take(10)->get();
        foreach ($deals as $deal) {
            $activities->push([
                'id' => 'deal_' . $deal->id,
                'type' => 'deal_moved',
                'description' => "Сделка обновлена: {$deal->title}",
                'userName' => $deal->assignedUser?->name ?? 'Система',
                'createdAt' => $deal->updated_at->toISOString(),
            ]);
        }

        // Последние Заметки
        $notes = \App\Models\Note::with('author')->latest()->take(10)->get();
        foreach ($notes as $n) {
            $activities->push([
                'id' => 'note_' . $n->id,
                'type' => 'note_added',
                'description' => \Illuminate\Support\Str::limit($n->content, 50),
                'userName' => $n->author?->name ?? 'Система',
                'createdAt' => $n->created_at->toISOString(),
            ]);
        }

        // Последние Клиенты
        $clients = Client::latest()->take(10)->get();
        foreach ($clients as $client) {
            $activities->push([
                'id' => 'client_' . $client->id,
                'type' => 'client_created',
                'description' => "Новый клиент: {$client->name}",
                'userName' => 'Система',
                'createdAt' => $client->created_at->toISOString(),
            ]);
        }

        // Сортируем все вместе по дате убывания и отдаем 20 свежих
        $sorted = $activities->sortByDesc('createdAt')->take(20)->values();

        return response()->json($sorted);
    }
}
