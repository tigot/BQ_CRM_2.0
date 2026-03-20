<?php

use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Log;

Log::info('Channels.php file loaded');

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

Broadcast::channel('whatsapp', function ($user = null) {
    \Illuminate\Support\Facades\Log::info('Broadcast auth for whatsapp channel', ['user' => $user->id ?? 'anonymous']);
    return true; // Разрешаем всем
});

Broadcast::channel('private-whatsapp', function ($user = null) {
    \Illuminate\Support\Facades\Log::info('Broadcast auth for private-whatsapp channel', ['user' => $user->id ?? 'anonymous']);
    return true; // Резервный вариант
});
