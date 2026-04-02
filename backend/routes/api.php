<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\LeadController;
use App\Http\Controllers\Api\ClientController;
use App\Http\Controllers\Api\DealController;
use App\Http\Controllers\Api\ConversationController;
use App\Http\Controllers\Api\WhatsAppAccountController;
use App\Http\Controllers\Api\InstagramController;
use App\Http\Controllers\Api\AIAgentController;
use App\Http\Controllers\Api\CallController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\SipConfigController;
use App\Http\Controllers\Api\KcellController;
use App\Http\Controllers\Api\BroadcastController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\FeedbackController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

use App\Http\Controllers\Api\ClientProfileController;

Route::prefix('v1')->group(function () {

    // ── Public routes ──────────────────────────────────────────────────
    Route::get('health', function() {
        return response()->json(['status' => 'ok', 'time' => now()]);
    });
    Route::post('auth/login', [AuthController::class, 'login']);

    // WhatsApp / SIP webhooks (аутентификация по секрету в заголовке)
    Route::post('whatsapp/webhook/message', [ConversationController::class, 'handleIncoming']);
    Route::post('whatsapp/webhook/sync', [ConversationController::class, 'handleSync']);
    Route::post('whatsapp/webhook/status', [WhatsAppAccountController::class, 'statusWebhook']);
    
    // Instagram webhooks
    Route::post('instagram/webhook/message', [InstagramController::class, 'webhookMessage']);
    Route::post('instagram/webhook/status', [InstagramController::class, 'webhookStatus']);

    Route::post('calls/incoming', [CallController::class, 'incoming']);

    // Внутренний endpoint для Node.js сервиса
    Route::get('whatsapp/internal/active-accounts', [WhatsAppAccountController::class, 'activeAccounts']);
    Route::get('instagram/internal/accounts', [InstagramController::class, 'index']);

    // ── Authenticated routes ───────────────────────────────────────────
    Route::middleware('auth:sanctum')->group(function () {

        // Auth
        Route::post('auth/logout', [AuthController::class, 'logout']);
        Route::get('auth/me', [AuthController::class, 'me']);
        Route::put('auth/profile', [AuthController::class, 'updateProfile']);

        // Upload
        Route::post('upload', [\App\Http\Controllers\Api\UploadController::class, 'store']);

        // Dashboard
        Route::get('dashboard/stats', [DashboardController::class, 'stats']);
        Route::get('dashboard/activities', [DashboardController::class, 'activities']);

        // Profile aggregation
        Route::get('client-profile', [ClientProfileController::class, 'getProfile']);

        // Leads
        Route::apiResource('leads', LeadController::class);
        Route::post('leads/{lead}/notes', [LeadController::class, 'addNote']);
        Route::put('leads/{lead}/status', [LeadController::class, 'updateStatus']);
        Route::post('leads/{lead}/convert', [LeadController::class, 'convert']);

        // Clients
        Route::apiResource('clients', ClientController::class);
        Route::post('clients/{client}/notes', [ClientController::class, 'addNote']);

        // Deals
        Route::apiResource('deals', DealController::class);
        Route::put('deals/{deal}/stage', [DealController::class, 'updateStage']);
        Route::post('deals/{deal}/notes', [DealController::class, 'addNote']);

        // Conversations & Messages
        Route::get('conversations/unread-count', [ConversationController::class, 'unreadCount']);
        Route::get('conversations', [ConversationController::class, 'index']);
        Route::post('conversations', [ConversationController::class, 'store']);
        Route::get('conversations/{conversation}', [ConversationController::class, 'show']);
        Route::get('conversations/{conversation}/messages', [ConversationController::class, 'messages']);
        Route::post('conversations/{conversation}/messages', [ConversationController::class, 'sendMessage']);
        Route::put('conversations/{conversation}/assign-manager', [ConversationController::class, 'assignManager']);
        Route::put('conversations/{conversation}/hand-off-ai', [ConversationController::class, 'handOffToAI']);
        Route::put('conversations/{conversation}/read', [ConversationController::class, 'markAsRead']);
        Route::put('conversations/{conversation}/resolve', [ConversationController::class, 'resolve']);

        // WhatsApp Accounts
        Route::apiResource('whatsapp', WhatsAppAccountController::class);
        Route::post('whatsapp/{whatsappAccount}/connect', [WhatsAppAccountController::class, 'connect']);
        Route::post('whatsapp/{whatsappAccount}/disconnect', [WhatsAppAccountController::class, 'disconnect']);
        Route::get('whatsapp/{whatsappAccount}/qr', [WhatsAppAccountController::class, 'getQR']);
        Route::post('whatsapp/{whatsappAccount}/sync', [WhatsAppAccountController::class, 'sync']);

        // Instagram Accounts
        Route::apiResource('instagram', InstagramController::class);
        Route::post('instagram/{instagram}/connect', [InstagramController::class, 'connect']);

        // AI Agents
        Route::apiResource('agents', AIAgentController::class);
        Route::put('agents/{agent}/toggle', [AIAgentController::class, 'toggle']);
        Route::post('agents/{agent}/test', [AIAgentController::class, 'test']);
        
        // AI Knowledge
        Route::get('ai/knowledge', [AIAgentController::class, 'getKnowledge']);
        Route::post('ai/knowledge', [AIAgentController::class, 'storeKnowledge']);
        Route::post('ai/knowledge/{id}/verify', [AIAgentController::class, 'verifyKnowledge']);
        Route::delete('ai/knowledge/{id}', [AIAgentController::class, 'deleteKnowledge']);

        // Calls
        Route::apiResource('calls', CallController::class)->only(['index', 'store', 'show', 'update']);

        // SIP Configuration
        Route::get('sip/config', [SipConfigController::class, 'show']);
        Route::put('sip/config', [SipConfigController::class, 'update']);

        // Kcell VATS Sync
        Route::post('kcell/sync-history', [KcellController::class, 'syncHistory']);
        Route::post('kcell/sync-call', [KcellController::class, 'syncCall']);

        // Broadcasts
        Route::apiResource('broadcasts', BroadcastController::class);
        Route::post('broadcasts/{broadcast}/start', [BroadcastController::class, 'start']);
        Route::post('broadcasts/{broadcast}/pause', [BroadcastController::class, 'pause']);

        // Users & Roles
        Route::get('users', [UserController::class, 'index']);
        Route::post('users', [UserController::class, 'store']);
        Route::put('users/{user}', [UserController::class, 'update']);
        Route::put('users/{user}/toggle-block', [UserController::class, 'toggleBlock']);
        Route::get('roles', [UserController::class, 'getRoles']);
        
        // Feedback
        Route::apiResource('feedback', FeedbackController::class);

        // Каталог
        Route::apiResource('catalog', \App\Http\Controllers\Api\CatalogController::class);

        // Быстрые ответы
        Route::apiResource('quick-replies', \App\Http\Controllers\Api\QuickReplyController::class)->except(['show']);
    });
});
