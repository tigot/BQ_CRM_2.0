<?php

return [
    'whatsapp' => [
        'url' => env('WHATSAPP_SERVICE_URL', 'http://localhost:3001'),
        'secret' => env('WHATSAPP_SECRET', ''),
    ],

    'sip' => [
        'webhook_secret' => env('SIP_WEBHOOK_SECRET', ''),
    ],

    'openai' => [
        'api_key' => env('OPENAI_API_KEY', ''),
        'default_model' => env('OPENAI_DEFAULT_MODEL', 'gpt-4o-mini'),
    ],

    'google_gemini' => [
        'api_key' => env('GEMINI_API_KEY', ''),
        'default_model' => env('GEMINI_API_MODEL', 'gemini-2.5-flash'),
    ],

    'kcell' => [
        'url' => env('KCELL_API_URL', 'https://balqaragai.vpbx.kcell.kz/crmapi/v1'),
        'key' => env('KCELL_API_KEY', ''),
    ],

    'instagram' => [
        'url' => env('INSTAGRAM_SERVICE_URL', 'http://localhost:3002'),
    ],
];
