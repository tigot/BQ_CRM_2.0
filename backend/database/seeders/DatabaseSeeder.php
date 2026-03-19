<?php

declare(strict_types=1);

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

final class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Отключаем проверку внешних ключей для корректной очистки и заполнения таблиц
        DB::statement('SET FOREIGN_KEY_CHECKS=0;');

        $this->call([
            // Системные настройки прав (Spatie Permission)
            PermissionsTableSeeder::class,
            RolesTableSeeder::class,
            
            // Пользователи и их конфигурации
            UsersTableSeeder::class,
            SipConfigsTableSeeder::class,
            
            // Связи ролей и прав
            RoleHasPermissionsTableSeeder::class,
            ModelHasRolesTableSeeder::class,
            ModelHasPermissionsTableSeeder::class,
            
            // Настройки CRM (Агенты и аккаунты)
            AiAgentsTableSeeder::class,
            WhatsappAccountsTableSeeder::class,
            
            // Данные CRM
            LeadsTableSeeder::class,
            ClientsTableSeeder::class,
            DealsTableSeeder::class,
            NotesTableSeeder::class,
            
            // Общение
            ConversationsTableSeeder::class,
            MessagesTableSeeder::class,
            CallsTableSeeder::class,
            
            // Дополнительные модули
            BroadcastsTableSeeder::class,
            BroadcastRecipientsTableSeeder::class,
            FeedbackTableSeeder::class,
            HolidaysTableSeeder::class,
            WeatherForecastsTableSeeder::class,
            AiMemoriesTableSeeder::class,
            ActivityLogTableSeeder::class,
        ]);

        // Включаем проверку внешних ключей обратно
        DB::statement('SET FOREIGN_KEY_CHECKS=1;');

        $this->command->info('✅ База данных успешно заполнена актуальными данными из текущей БД!');
    }
}
