<?php

declare(strict_types=1);

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

final class WhatsAppService
{
    private string $baseUrl;
    private string $secret;

    public function __construct()
    {
        $this->baseUrl = config('services.whatsapp.url', 'http://localhost:3001');
        $this->secret = config('services.whatsapp.secret', '');
    }

    /**
     * Инициализировать WhatsApp сессию
     */
    public function initSession(int|string $accountId): bool
    {
        try {
            $response = Http::withHeaders($this->headers())
                ->timeout(10)
                ->post("{$this->baseUrl}/sessions/{$accountId}/init");

            return $response->successful();
        } catch (\Exception $e) {
            Log::error('WhatsApp initSession failed', ['error' => $e->getMessage()]);
            return false;
        }
    }

    /**
     * Отключить сессию
     */
    public function disconnect(int|string $accountId): bool
    {
        try {
            $response = Http::withHeaders($this->headers())
                ->timeout(10)
                ->delete("{$this->baseUrl}/sessions/{$accountId}");

            return $response->successful();
        } catch (\Exception $e) {
            Log::error('WhatsApp disconnect failed', ['error' => $e->getMessage()]);
            return false;
        }
    }

    /**
     * Отправить сообщение (текстовое или медиа)
     */
    public function sendMessage(int|string $accountId, string $phone, string $message, ?string $mediaUrl = null): bool
    {
        try {
            // Форматировать номер для WhatsApp
            $chatId = $this->formatChatId($phone);

            $payload = [
                'chatId' => $chatId,
                'message' => $message,
            ];

            if ($mediaUrl) {
                $payload['mediaUrl'] = $mediaUrl;
            }

            $response = Http::withHeaders($this->headers())
                ->timeout(15)
                ->post("{$this->baseUrl}/sessions/{$accountId}/send", $payload);

            if (!$response->successful()) {
                Log::warning('WhatsApp send failed', [
                    'accountId' => $accountId,
                    'phone' => $phone,
                    'status' => $response->status(),
                    'body' => $response->body(),
                ]);
            }

            return $response->successful();
        } catch (\Exception $e) {
            Log::error('WhatsApp sendMessage error', ['error' => $e->getMessage()]);
            return false;
        }
    }

    /**
     * Получить QR код сессии
     */
    public function getQR(int|string $accountId): ?string
    {
        try {
            $response = Http::withHeaders($this->headers())
                ->timeout(5)
                ->get("{$this->baseUrl}/sessions/{$accountId}/qr");

            if ($response->successful()) {
                return $response->json('qr');
            }
        } catch (\Exception $e) {
            Log::error('WhatsApp getQR failed', ['error' => $e->getMessage()]);
        }

        return null;
    }

    public function syncHistory(int|string $accountId, int $limit = 100): bool
    {
        try {
            $response = Http::withHeaders($this->headers())
                ->timeout(60) // Увеличиваем таймаут для синхронизации
                ->post("{$this->baseUrl}/sessions/{$accountId}/sync", [
                    'limit' => $limit
                ]);

            return $response->successful();
        } catch (\Exception $e) {
            Log::error('WhatsApp syncHistory failed', ['error' => $e->getMessage()]);
            return false;
        }
    }

    /**
     * Отправить изображение через WhatsApp
     */
    public function sendImage(int|string $accountId, string $phone, string $imageUrl, string $caption = ''): ?array
    {
        try {
            $chatId = $this->formatChatId($phone);
            $response = Http::withHeaders($this->headers())
                ->timeout(30)
                ->post("{$this->baseUrl}/sessions/{$accountId}/send-image", [
                    'chatId' => $chatId,
                    'imageUrl' => $imageUrl,
                    'caption' => $caption,
                ]);

            if ($response->successful()) {
                return $response->json();
            }

            Log::warning('WhatsApp sendImage failed', ['status' => $response->status()]);
            return null;
        } catch (\Exception $e) {
            Log::error('WhatsApp sendImage error', ['error' => $e->getMessage()]);
            return null;
        }
    }

    /**
     * Форматировать номер в WhatsApp chatId (77001234567@c.us)
     */
    private function formatChatId(string $phone): string
    {
        // Если это группа, возвращаем как есть
        if (str_ends_with($phone, '@g.us')) {
            return $phone;
        }

        // Убрать все нецифровые символы
        $digits = preg_replace('/\D/', '', $phone);

        // Если начинается с 8 (казахский формат), меняем на 7
        if (str_starts_with($digits, '8') && strlen($digits) === 11) {
            $digits = '7' . substr($digits, 1);
        }

        // Если 10 цифр и начинается на 7, это вероятно 7747... без + (оставляем)
        // Если 11 цифр и начинается на 7, это полный формат (7747...)

        return "{$digits}@c.us";
    }

    private function headers(): array
    {
        return [
            'X-WhatsApp-Secret' => $this->secret,
            'Content-Type' => 'application/json',
            'Accept' => 'application/json',
        ];
    }
}
