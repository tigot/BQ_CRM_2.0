<?php

use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Log;


Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

Broadcast::channel('whatsapp', function ($user = null) {
    return true; // Разрешаем всем
});

Broadcast::channel('private-whatsapp', function ($user = null) {
    return true; // Резервный вариант
});
