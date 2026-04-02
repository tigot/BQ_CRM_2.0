<?php

/**
 * CORS Configuration
 *
 * Разрешённые origins берутся из env:
 *   FRONTEND_URL  — основной фронтенд (dev: http://localhost:3000 | prod: https://crm.ttml.ru)
 *   CORS_ALLOWED_ORIGINS — дополнительные домены через запятую (опционально)
 *
 * Для wildcard-поддоменов используйте CORS_ALLOWED_PATTERN, например:
 *   CORS_ALLOWED_PATTERN=https://.*\.ttml\.ru
 */

$frontendUrl = env('FRONTEND_URL', 'http://localhost:3000');

// Парсим дополнительные origins из env (запятая-разделённый список)
$extraOrigins = array_filter(
    array_map('trim', explode(',', env('CORS_ALLOWED_ORIGINS', ''))),
    fn(string $o) => $o !== ''
);

// Если FRONTEND_URL = '*', разрешаем все origins (для dev-окружения)
if ($frontendUrl === '*') {
    $allowedOrigins = ['*'];
} else {
    $allowedOrigins = array_unique(array_merge([$frontendUrl], $extraOrigins));
}

// Wildcard-паттерн (regex) для поддоменов — env: CORS_ALLOWED_PATTERN
$allowedPatterns = array_filter([env('CORS_ALLOWED_PATTERN', '')], fn(string $p) => $p !== '');

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie', 'broadcasting/auth'],
    'allowed_methods' => ['*'],
    'allowed_origins' => $allowedOrigins,
    'allowed_origins_patterns' => array_values($allowedPatterns),
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    // credentials: false при wildcard (браузеры запрещают * + credentials),
    // true для конкретных доменов — нужно для broadcasting/auth
    'supports_credentials' => $frontendUrl !== '*',
];
