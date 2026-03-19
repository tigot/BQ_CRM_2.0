<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DealsTableSeeder extends Seeder
{

    /**
     * Auto generated seed file
     *
     * @return void
     */
    public function run()
    {
        

        \DB::table('deals')->delete();
        
        
        
    }
}