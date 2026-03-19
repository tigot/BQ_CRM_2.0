<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class PermissionsTableSeeder extends Seeder
{

    /**
     * Auto generated seed file
     *
     * @return void
     */
    public function run()
    {
        

        \DB::table('permissions')->delete();
        
        \DB::table('permissions')->insert(array (
            0 => 
            array (
                'id' => 1,
                'name' => 'dashboard.view',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:39',
                'updated_at' => '2026-03-19 17:29:39',
            ),
            1 => 
            array (
                'id' => 2,
                'name' => 'dashboard.create',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:39',
                'updated_at' => '2026-03-19 17:29:39',
            ),
            2 => 
            array (
                'id' => 3,
                'name' => 'dashboard.edit',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:41',
                'updated_at' => '2026-03-19 17:29:41',
            ),
            3 => 
            array (
                'id' => 4,
                'name' => 'dashboard.delete',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:43',
                'updated_at' => '2026-03-19 17:29:43',
            ),
            4 => 
            array (
                'id' => 5,
                'name' => 'leads.view',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:43',
                'updated_at' => '2026-03-19 17:29:43',
            ),
            5 => 
            array (
                'id' => 6,
                'name' => 'leads.create',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:45',
                'updated_at' => '2026-03-19 17:29:45',
            ),
            6 => 
            array (
                'id' => 7,
                'name' => 'leads.edit',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:46',
                'updated_at' => '2026-03-19 17:29:46',
            ),
            7 => 
            array (
                'id' => 8,
                'name' => 'leads.delete',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:47',
                'updated_at' => '2026-03-19 17:29:47',
            ),
            8 => 
            array (
                'id' => 9,
                'name' => 'clients.view',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:47',
                'updated_at' => '2026-03-19 17:29:47',
            ),
            9 => 
            array (
                'id' => 10,
                'name' => 'clients.create',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:47',
                'updated_at' => '2026-03-19 17:29:47',
            ),
            10 => 
            array (
                'id' => 11,
                'name' => 'clients.edit',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            11 => 
            array (
                'id' => 12,
                'name' => 'clients.delete',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            12 => 
            array (
                'id' => 13,
                'name' => 'deals.view',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            13 => 
            array (
                'id' => 14,
                'name' => 'deals.create',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            14 => 
            array (
                'id' => 15,
                'name' => 'deals.edit',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            15 => 
            array (
                'id' => 16,
                'name' => 'deals.delete',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            16 => 
            array (
                'id' => 17,
                'name' => 'whatsapp.view',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            17 => 
            array (
                'id' => 18,
                'name' => 'whatsapp.create',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            18 => 
            array (
                'id' => 19,
                'name' => 'whatsapp.edit',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            19 => 
            array (
                'id' => 20,
                'name' => 'whatsapp.delete',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            20 => 
            array (
                'id' => 21,
                'name' => 'broadcast.view',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            21 => 
            array (
                'id' => 22,
                'name' => 'broadcast.create',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            22 => 
            array (
                'id' => 23,
                'name' => 'broadcast.edit',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            23 => 
            array (
                'id' => 24,
                'name' => 'broadcast.delete',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            24 => 
            array (
                'id' => 25,
                'name' => 'ai_agents.view',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            25 => 
            array (
                'id' => 26,
                'name' => 'ai_agents.create',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            26 => 
            array (
                'id' => 27,
                'name' => 'ai_agents.edit',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            27 => 
            array (
                'id' => 28,
                'name' => 'ai_agents.delete',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            28 => 
            array (
                'id' => 29,
                'name' => 'calls.view',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            29 => 
            array (
                'id' => 30,
                'name' => 'calls.create',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            30 => 
            array (
                'id' => 31,
                'name' => 'calls.edit',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            31 => 
            array (
                'id' => 32,
                'name' => 'calls.delete',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            32 => 
            array (
                'id' => 33,
                'name' => 'analytics.view',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            33 => 
            array (
                'id' => 34,
                'name' => 'analytics.create',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            34 => 
            array (
                'id' => 35,
                'name' => 'analytics.edit',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            35 => 
            array (
                'id' => 36,
                'name' => 'analytics.delete',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            36 => 
            array (
                'id' => 37,
                'name' => 'settings.view',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            37 => 
            array (
                'id' => 38,
                'name' => 'settings.create',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            38 => 
            array (
                'id' => 39,
                'name' => 'settings.edit',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            39 => 
            array (
                'id' => 40,
                'name' => 'settings.delete',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            40 => 
            array (
                'id' => 41,
                'name' => 'users_manage.view',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            41 => 
            array (
                'id' => 42,
                'name' => 'users_manage.create',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            42 => 
            array (
                'id' => 43,
                'name' => 'users_manage.edit',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            43 => 
            array (
                'id' => 44,
                'name' => 'users_manage.delete',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            44 => 
            array (
                'id' => 45,
                'name' => 'users.block',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            45 => 
            array (
                'id' => 46,
                'name' => 'users.assign_role',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
        ));
        
        
    }
}