<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

use Illuminate\Support\Facades\Gate;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // ПРАВА ДОСТУПА: Админы имеют доступ ко всему
        Gate::before(function ($user, $ability) {
            if ($user->hasRole(['super_admin', 'administrator', 'admin'])) {
                return true;
            }
        });

        // 1. Дашборд и Аналитика
        Gate::define('dashboard.view', fn($user) => (bool)$user->dashboard_enabled);
        Gate::define('analytics.view', fn($user) => (bool)$user->dashboard_enabled);

        // 2. WhatsApp
        Gate::define('whatsapp.view', fn($user) => (bool)$user->whatsapp_enabled);
        Gate::define('whatsapp.edit', fn($user) => (bool)$user->whatsapp_enabled);

        // 3. Лиды и Воронка
        Gate::define('leads.view', fn($user) => (bool)$user->pipeline_enabled);
        Gate::define('leads.create', fn($user) => (bool)$user->pipeline_enabled);
        Gate::define('leads.edit', fn($user) => (bool)$user->pipeline_enabled);
        Gate::define('leads.delete', fn($user) => (bool)$user->pipeline_enabled);

        // 4. Сделки
        Gate::define('deals.view', fn($user) => (bool)$user->pipeline_enabled);
        Gate::define('deals.create', fn($user) => (bool)$user->pipeline_enabled);
        Gate::define('deals.edit', fn($user) => (bool)$user->pipeline_enabled);
        Gate::define('deals.delete', fn($user) => (bool)$user->pipeline_enabled);

        // 5. Клиенты
        Gate::define('clients.view', fn($user) => (bool)$user->clients_enabled);
        Gate::define('clients.create', fn($user) => (bool)$user->clients_enabled);
        Gate::define('clients.edit', fn($user) => (bool)$user->clients_enabled);
        Gate::define('clients.delete', fn($user) => (bool)$user->clients_enabled);

        // 6. Рассылки
        Gate::define('broadcast.view', fn($user) => (bool)$user->broadcast_enabled);
        Gate::define('broadcast.create', fn($user) => (bool)$user->broadcast_enabled);
        Gate::define('broadcast.edit', fn($user) => (bool)$user->broadcast_enabled);

        // 7. AI Агенты
        Gate::define('ai_agents.view', fn($user) => (bool)$user->agents_enabled);
        Gate::define('ai_agents.create', fn($user) => (bool)$user->agents_enabled);
        Gate::define('ai_agents.edit', fn($user) => (bool)$user->agents_enabled);
        
        // 8. Телефония и звонки
        Gate::define('sip.view', fn($user) => (bool)$user->sip_enabled);
        Gate::define('sip.edit', fn($user) => (bool)$user->sip_enabled);
        Gate::define('calls.view', fn($user) => (bool)$user->sip_enabled);
        Gate::define('calls.delete', fn($user) => (bool)$user->sip_enabled);
    }
}
