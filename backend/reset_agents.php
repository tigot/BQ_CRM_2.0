<?php

require __DIR__ . '/vendor/autoload.php';
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\AIAgent;
use App\Models\WhatsAppAccount;
use Illuminate\Support\Facades\DB;

try {
    echo "Starting deep reset...\n";
    DB::statement('SET FOREIGN_KEY_CHECKS=0;');
    DB::table('ai_agents')->truncate();
    DB::statement('SET FOREIGN_KEY_CHECKS=1;');
    echo "AI Agents table truncated.\n";
    
    $router = AIAgent::create([
        'name' => 'Умный Маршрутизатор (Главный)',
        'description' => 'Основной агент для распределения запросов.',
        'role' => 'router',
        'system_prompt' => "Ты главный диспетчер. Модель gemini-2.5-flash.\nЕсли клиент хочет ЗАБРОНИРОВАТЬ стол - верни ответ ROUTE_TO: [ID Менеджера бронирования].\nЕсли у клиента ПРОБЛЕМА/ЖАЛОБА - верни ответ ROUTE_TO: [ID Менеджера по проблемам].\nИначе отвечай сам.\n\nВАЖНО: Дождись пока администратор создаст этих агентов и впиши их ID сюда.",
        'is_active' => true,
        'model' => 'gemini-2.5-flash',
        'response_delay' => 20000 
    ]);
    
    WhatsAppAccount::query()->update(['default_agent_id' => $router->id]);
    echo "Router created with ID: " . $router->id . " (Usually 1).\n";
    echo "Reset complete.\n";
} catch (\Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
