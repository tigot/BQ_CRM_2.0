<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class RolesTableSeeder extends Seeder
{

    /**
     * Auto generated seed file
     *
     * @return void
     */
    public function run()
    {
        

        \DB::table('roles')->delete();
        
        \DB::table('roles')->insert(array (
            0 => 
            array (
                'id' => 1,
                'name' => 'super_admin',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            1 => 
            array (
                'id' => 2,
                'name' => 'administrator',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
            2 => 
            array (
                'id' => 3,
                'name' => 'manager',
                'guard_name' => 'web',
                'created_at' => '2026-03-19 17:29:48',
                'updated_at' => '2026-03-19 17:29:48',
            ),
        ));
        
        
    }
}