<?php

namespace App\Jobs;

use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class TrainAIMemory implements ShouldQueue
{
    use Queueable;

    public function __construct(
        protected string $content,
        protected ?string $context = null
    ) {}

    public function handle(): void
    {
        $apiKey = config('services.google_gemini.api_key');
        $model = 'gemini-2.5-flash';
        $url = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$apiKey}";

        if (empty($this->content)) return;

        $prompt = "Ты - аналитик базы отдыха BalQaragai. Твоя задача: прочитать ответ менеджера клиенту и извлечь из него ПОСТОЯННЫЙ ФАКТ об инфраструктуре, правилах или услугах.\n\n";
        if ($this->context) {
            $prompt .= "КОНТЕКСТ (Вопрос клиента): {$this->context}\n";
        }
        $prompt .= "ОТВЕТ МЕНЕДЖЕРА: {$this->content}\n\n";
        
        $prompt .= "ПРАВИЛА:\n";
        $prompt .= "1. Извлекай только то, что НЕ изменится завтра (например, наличие мангала, правила входа, цены).\n";
        $prompt .= "2. ИГНОРИРУЙ временные вещи (например, 'сруб свободен сегодня', 'я сейчас уточню', 'Иван, здравствуйте').\n";
        $prompt .= "3. ИГНОРИРУЙ исключения для конкретного человека (например, 'вам можно с собакой сегодня').\n";
        $prompt .= "4. Формат ответа - СУРОВЫЙ JSON: {\"key\": \"уникальный_ключ_на_английском\", \"fact\": \"краткий факт на русском\", \"category\": \"категория\"}.\n";
        $prompt .= "Если полезных фактов нет, верни пустой JSON {}.\n";

        $payload = [
            'contents' => [['parts' => [['text' => $prompt]]]],
            'generationConfig' => [
                'response_mime_type' => 'application/json',
            ]
        ];

        try {
            $response = \Illuminate\Support\Facades\Http::withoutVerifying()->post($url, $payload);
            
            if ($response->successful()) {
                $res = $response->json();
                $text = $res['candidates'][0]['content']['parts'][0]['text'] ?? '{}';
                $data = json_decode($text, true);

                if (!empty($data['key']) && !empty($data['fact'])) {
                    \App\Models\AIMemory::updateOrCreate(
                        ['key' => $data['key']],
                        [
                            'content' => $data['fact'],
                            'category' => $data['category'] ?? 'general',
                            'is_verified' => false // Требует подтверждения менеджером в админке
                        ]
                    );

                    logger()->info("[AI Trainer] Изучен новый факт: " . $data['fact']);
                }
            }
        } catch (\Exception $e) {
            logger()->error("[AI Trainer] Ошибка обучения: " . $e->getMessage());
        }
    }
}
