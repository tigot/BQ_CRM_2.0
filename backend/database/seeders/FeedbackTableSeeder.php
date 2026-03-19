<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class FeedbackTableSeeder extends Seeder
{

    /**
     * Auto generated seed file
     *
     * @return void
     */
    public function run()
    {
        

        \DB::table('feedback')->delete();
        
        \DB::table('feedback')->insert(array (
            0 => 
            array (
                'id' => 1,
                'user_id' => 1,
                'type' => 'other',
                'content' => 'Тест',
                'status' => 'in_progress',
                'created_at' => '2026-03-19 11:52:12',
                'updated_at' => '2026-03-19 11:56:18',
            ),
        ));
        
        
    }
}