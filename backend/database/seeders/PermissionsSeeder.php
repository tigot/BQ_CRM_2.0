<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;
use App\Models\User;

class PermissionsSeeder extends Seeder
{
    public function run(): void
    {
        // Reset cached roles and permissions
        app()[\Spatie\Permission\PermissionRegistrar::class]->forgetCachedPermissions();

        // 1. Создаем разрешения (Права доступа к разделам)
        $sections = [
            'dashboard',
            'leads',
            'clients',
            'deals',
            'whatsapp',
            'broadcast',
            'ai_agents',
            'calls',
            'analytics',
            'settings',
            'users_manage'
        ];

        $actions = ['view', 'create', 'edit', 'delete'];

        foreach ($sections as $section) {
            foreach ($actions as $action) {
                Permission::findOrCreate("{$section}.{$action}");
            }
        }

        // Специальные права
        Permission::findOrCreate('users.block');
        Permission::findOrCreate('users.assign_role');

        // 2. Создаем роли и назначаем права

        // SUPER ADMIN - Полный доступ ко всему бесплатно
        $superAdmin = Role::findOrCreate('super_admin');
        // Super Admin получает все права через Gate::after в AuthServiceProvider или просто здесь
        $superAdmin->givePermissionTo(Permission::all());

        // ADMINISTRATOR - Полный доступ к CRM, управление пользователями (кроме Super Admin)
        $administrator = Role::findOrCreate('administrator');
        $administrator->givePermissionTo(Permission::all());
        $administrator->revokePermissionTo('users.assign_role'); // Не может менять роли на Super Admin (логика в контроллере)

        // MANAGER - Только работа с клиентами
        $manager = Role::findOrCreate('manager');
        $manager->givePermissionTo([
            'dashboard.view',
            'leads.view', 'leads.create', 'leads.edit',
            'clients.view', 'clients.edit',
            'deals.view', 'deals.create', 'deals.edit',
            'whatsapp.view',
            'calls.view',
        ]);

        // 3. Назначаем роли существующим пользователям (из DatabaseSeeder)
        $mainAdmin = User::where('email', 'admin@bqcrm.kz')->first();
        if ($mainAdmin) {
            $mainAdmin->assignRole('super_admin');
        }

        $adminUser = User::where('email', 'admin@crm.kz')->first();
        if ($adminUser) {
            $adminUser->assignRole('super_admin');
        }

        $managerUser = User::where('email', 'manager@crm.kz')->first();
        if ($managerUser) {
            $managerUser->assignRole('manager');
        }
        
        $supervisor = User::where('email', 'supervisor@crm.kz')->first();
        if ($supervisor) {
            $supervisor->assignRole('administrator');
        }
    }
}
