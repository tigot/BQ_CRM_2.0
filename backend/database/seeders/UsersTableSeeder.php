<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class UsersTableSeeder extends Seeder
{

    /**
     * Auto generated seed file
     *
     * @return void
     */
    public function run()
    {
        

        \DB::table('users')->delete();
        
        \DB::table('users')->insert(array (
            0 => 
            array (
                'id' => 1,
                'name' => 'Super Admin',
                'email' => 'admin@bqcrm.kz',
                'password' => '$2y$12$WvLfoFtOUYKnjaZPnUfxBuZEAgfqHZVBDIcTToUM3tXF8.IGfo87O',
                'role' => 'admin',
                'avatar' => NULL,
                'phone' => NULL,
                'is_active' => 1,
                'sip_enabled' => 1,
                'whatsapp_enabled' => 1,
                'pipeline_enabled' => 1,
                'broadcast_enabled' => 1,
                'clients_enabled' => 1,
                'agents_enabled' => 1,
                'dashboard_enabled' => 1,
                'remember_token' => NULL,
                'created_at' => '2026-03-19 10:11:37',
                'updated_at' => '2026-03-19 10:11:37',
            ),
            1 => 
            array (
                'id' => 2,
                'name' => 'Администратор',
                'email' => 'admin@crm.kz',
                'password' => '$2y$12$AXFS9RA/tbmtsLRDX6Bp8OLLdKdad7hoooSlmhu25XWJ3ntKknuFO',
                'role' => 'admin',
                'avatar' => NULL,
                'phone' => '+77001234567',
                'is_active' => 1,
                'sip_enabled' => 1,
                'whatsapp_enabled' => 1,
                'pipeline_enabled' => 1,
                'broadcast_enabled' => 1,
                'clients_enabled' => 1,
                'agents_enabled' => 1,
                'dashboard_enabled' => 1,
                'remember_token' => NULL,
                'created_at' => '2026-03-19 10:11:38',
                'updated_at' => '2026-03-19 10:11:38',
            ),
            2 => 
            array (
                'id' => 3,
                'name' => 'Алия Сериккызы',
                'email' => 'manager@crm.kz',
                'password' => '$2y$12$hJaQVAysf8a6xKBlRMBOyOSoxR0D6WJEF2hT7xfstF5DuQUVwWfyW',
                'role' => 'manager',
                'avatar' => NULL,
                'phone' => '+77001234568',
                'is_active' => 1,
                'sip_enabled' => 1,
                'whatsapp_enabled' => 1,
                'pipeline_enabled' => 1,
                'broadcast_enabled' => 1,
                'clients_enabled' => 1,
                'agents_enabled' => 1,
                'dashboard_enabled' => 1,
                'remember_token' => NULL,
                'created_at' => '2026-03-19 10:11:38',
                'updated_at' => '2026-03-19 10:11:38',
            ),
            3 => 
            array (
                'id' => 4,
                'name' => 'Иван Петров',
                'email' => 'ivan@crm.kz',
                'password' => '$2y$12$Q.yF3GidTAVqizksh0dTReyRBiYadw2.se5eR8qnNG7gW9.TzbMnC',
                'role' => 'manager',
                'avatar' => NULL,
                'phone' => '+77001234569',
                'is_active' => 1,
                'sip_enabled' => 1,
                'whatsapp_enabled' => 1,
                'pipeline_enabled' => 1,
                'broadcast_enabled' => 1,
                'clients_enabled' => 1,
                'agents_enabled' => 1,
                'dashboard_enabled' => 1,
                'remember_token' => NULL,
                'created_at' => '2026-03-19 10:11:38',
                'updated_at' => '2026-03-19 10:11:38',
            ),
            4 => 
            array (
                'id' => 5,
                'name' => 'Руководитель отдела',
                'email' => 'supervisor@crm.kz',
                'password' => '$2y$12$UsnAQZyXJ3DcquDnXnR7i.Gy.QHWDKStuWXXZkrcejUgG0ydCkPyS',
                'role' => 'supervisor',
                'avatar' => NULL,
                'phone' => '+77001234570',
                'is_active' => 1,
                'sip_enabled' => 1,
                'whatsapp_enabled' => 1,
                'pipeline_enabled' => 1,
                'broadcast_enabled' => 1,
                'clients_enabled' => 1,
                'agents_enabled' => 1,
                'dashboard_enabled' => 1,
                'remember_token' => NULL,
                'created_at' => '2026-03-19 10:11:38',
                'updated_at' => '2026-03-19 10:11:38',
            ),
        ));
        
        
    }
}