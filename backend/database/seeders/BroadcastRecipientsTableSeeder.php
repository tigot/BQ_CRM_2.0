<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class BroadcastRecipientsTableSeeder extends Seeder
{

    /**
     * Auto generated seed file
     *
     * @return void
     */
    public function run()
    {
        

        \DB::table('broadcast_recipients')->delete();
        
        
        
    }
}