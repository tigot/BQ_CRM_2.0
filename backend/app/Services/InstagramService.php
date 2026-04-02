<?php

declare(strict_types=1);

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

final class InstagramService
{
    private string $baseUrl;

    public function __construct()
    {
        $this->baseUrl = config('services.instagram.url', 'http://localhost:3002');
    }

    /**
     * Send a direct message via Instagram private API (Node.js microservice)
     */
    public function sendMessage($accountId, string $username, string $content): bool
    {
        if (!$accountId) {
            Log::error('[InstagramService] No accountId provided');
            return false;
        }

        try {
            Log::info('[IG] Sending POST to Node.js...', ['url' => "{$this->baseUrl}/send-message", 'payload' => [
                'accountId' => (string) $accountId,
                'username' => $username,
                'content' => $content
            ]]);

            $response = Http::post("{$this->baseUrl}/send-message", [
                'accountId' => (string) $accountId,
                'username' => $username,
                'content' => $content,
            ]);

            Log::info('[IG] Node.js response received', [
                'status' => $response->status(),
                'body' => $response->body()
            ]);

            if ($response->successful()) {
                return true;
            }
            
            Log::error("[IG] Instagram message failed: Status {$response->status()}", ['body' => $response->body()]);
            return false;
        } catch (\Exception $e) {
            Log::error("[IG] Instagram service exception: {$e->getMessage()}", ['trace' => $e->getTraceAsString()]);
            return false;
        }
    }
}
