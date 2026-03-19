<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class SipConfigsTableSeeder extends Seeder
{

    /**
     * Auto generated seed file
     *
     * @return void
     */
    public function run()
    {
        

        \DB::table('sip_configs')->delete();
        
        \DB::table('sip_configs')->insert(array (
            0 => 
            array (
                'id' => 1,
                'user_id' => 2,
                'server' => 'balqaragai.vpbx.kcell.kz',
                'username' => '101',
                'password' => 'eyJpdiI6IjRXRHFrRFZBeUFZYnVmbk1mUFRlb3c9PSIsInZhbHVlIjoiaE1pVU1rZ0tBZEFFSzhCTnpETkVWUT09IiwibWFjIjoiODAzMTk1YzJiZmVmZGJlNjczMDEwZjYzNzQ2NzRkYTMxM2EzMGNhNWJiYTYzZGU1ZTJlZTQ5MmI2ODg5Mjc0YyIsInRhZyI6IiJ9',
                'port' => 8089,
                'transport' => 'wss',
                'is_active' => 1,
                'created_at' => '2026-03-19 10:11:38',
                'updated_at' => '2026-03-19 10:11:38',
            ),
            1 => 
            array (
                'id' => 2,
                'user_id' => 3,
                'server' => 'balqaragai.vpbx.kcell.kz',
                'username' => '102',
                'password' => 'eyJpdiI6Ilg5TVpFRXNWZFZxZjNSMk50MGZYVWc9PSIsInZhbHVlIjoibHFod0lDV1V0MHhUczZyNDdmdU8ydz09IiwibWFjIjoiNDU1ZjIzOTUzMmUzZDkzYWIxMTc1MDBkZWE0NTI5MzdmY2FhNjM0ZDM2Y2JmNjhjZTYyYTdiMTE2ODM2NzBlMiIsInRhZyI6IiJ9',
                'port' => 8089,
                'transport' => 'wss',
                'is_active' => 1,
                'created_at' => '2026-03-19 10:11:38',
                'updated_at' => '2026-03-19 10:11:38',
            ),
            2 => 
            array (
                'id' => 3,
                'user_id' => 1,
                'server' => 'wss://balqaragai.vpbx.kcell.kz',
                'username' => 'abdrahimova_zhanerke@balqaragai.vpbx.kcell.kz',
                'password' => 'eyJpdiI6ImFMSzA3cDVFdlNad0ttVUwyUTU0cXc9PSIsInZhbHVlIjoiVjlqRUpyUS9UeHhnZy9UK2cwZVU3UT09IiwibWFjIjoiODBkMDJkMmUzOGI5MmIwNDM1ZTBhYjNiZWE0MGEyMWQ5NmI4MDA2NTA0MjExZDQ3YWYwNzJiYWM4MWYxMDRhMiIsInRhZyI6IiJ9',
                'port' => 5060,
                'transport' => 'wss',
                'is_active' => 1,
                'created_at' => '2026-03-19 10:23:46',
                'updated_at' => '2026-03-19 10:23:46',
            ),
        ));
        
        
    }
}