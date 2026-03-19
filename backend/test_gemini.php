<?php

require __DIR__ . '/vendor/autoload.php';
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use Illuminate\Support\Facades\Http;

$apiKey = env('GEMINI_API_KEY');
$model = "gemini-2.5-flash";
$url = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$apiKey}";

$payload = [
    'contents' => [
        ['role' => 'user', 'parts' => [['text' => 'Привет, ты работаешь?']]]
    ],
    'generationConfig' => [
        'temperature' => 0.7,
        'maxOutputTokens' => 100,
    ],
];

$response = Http::acceptJson()
    ->withoutVerifying()
    ->post($url, $payload);

echo "Status: " . $response->status() . "\n";
echo "Body: " . $response->body() . "\n";
if ($response->successful()) {
    echo "Success!\n";
} else {
    echo "Failed with model gemini-2.5-flash\n";
    
    // Попробуем gemini-1.5-flash как запасной вариант для теста
    $model_fallback = "gemini-1.5-flash";
    $url_fallback = "https://generativelanguage.googleapis.com/v1beta/models/{$model_fallback}:generateContent?key={$apiKey}";
    $response_fallback = Http::acceptJson()
        ->withoutVerifying()
        ->post($url_fallback, $payload);
    
    echo "Fallback test (1.5-flash) Status: " . $response_fallback->status() . "\n";
    if ($response_fallback->successful()) {
        echo "Gemini 1.5-flash is working with this key.\n";
    }
}
