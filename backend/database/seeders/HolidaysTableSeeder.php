<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class HolidaysTableSeeder extends Seeder
{

    /**
     * Auto generated seed file
     *
     * @return void
     */
    public function run()
    {
        

        \DB::table('holidays')->delete();
        
        \DB::table('holidays')->insert(array (
            0 => 
            array (
                'id' => 1,
                'date' => '2026-01-01',
                'name' => 'Жаңа жыл',
                'is_holiday' => 1,
                'created_at' => '2026-03-19 18:21:57',
                'updated_at' => '2026-03-19 18:21:57',
            ),
            1 => 
            array (
                'id' => 2,
                'date' => '2026-01-02',
                'name' => 'Жаңа жыл',
                'is_holiday' => 1,
                'created_at' => '2026-03-19 18:21:57',
                'updated_at' => '2026-03-19 18:21:57',
            ),
            2 => 
            array (
                'id' => 3,
                'date' => '2026-03-08',
                'name' => 'Халықаралық әйелдер күні',
                'is_holiday' => 1,
                'created_at' => '2026-03-19 18:21:57',
                'updated_at' => '2026-03-19 18:21:57',
            ),
            3 => 
            array (
                'id' => 4,
                'date' => '2026-03-21',
                'name' => 'Наурыз мейрамы',
                'is_holiday' => 1,
                'created_at' => '2026-03-19 18:21:57',
                'updated_at' => '2026-03-19 18:21:57',
            ),
            4 => 
            array (
                'id' => 5,
                'date' => '2026-03-22',
                'name' => 'Наурыз мейрамы',
                'is_holiday' => 1,
                'created_at' => '2026-03-19 18:21:57',
                'updated_at' => '2026-03-19 18:21:57',
            ),
            5 => 
            array (
                'id' => 6,
                'date' => '2026-03-23',
                'name' => 'Наурыз мейрамы',
                'is_holiday' => 1,
                'created_at' => '2026-03-19 18:21:57',
                'updated_at' => '2026-03-19 18:21:57',
            ),
            6 => 
            array (
                'id' => 7,
                'date' => '2026-05-01',
                'name' => 'Қазақстан халқының',
                'is_holiday' => 1,
                'created_at' => '2026-03-19 18:21:57',
                'updated_at' => '2026-03-19 18:21:57',
            ),
            7 => 
            array (
                'id' => 8,
                'date' => '2026-05-07',
                'name' => 'Отан Қорғаушы күні',
                'is_holiday' => 1,
                'created_at' => '2026-03-19 18:21:57',
                'updated_at' => '2026-03-19 18:21:57',
            ),
            8 => 
            array (
                'id' => 9,
                'date' => '2026-05-09',
                'name' => 'Жеңіс күні',
                'is_holiday' => 1,
                'created_at' => '2026-03-19 18:21:57',
                'updated_at' => '2026-03-19 18:21:57',
            ),
            9 => 
            array (
                'id' => 10,
                'date' => '2026-07-06',
                'name' => 'Астана күні',
                'is_holiday' => 1,
                'created_at' => '2026-03-19 18:21:57',
                'updated_at' => '2026-03-19 18:21:57',
            ),
            10 => 
            array (
                'id' => 11,
                'date' => '2026-08-30',
                'name' => 'Конституция күні',
                'is_holiday' => 1,
                'created_at' => '2026-03-19 18:21:57',
                'updated_at' => '2026-03-19 18:21:57',
            ),
            11 => 
            array (
                'id' => 12,
                'date' => '2026-10-25',
                'name' => 'Республика күні',
                'is_holiday' => 1,
                'created_at' => '2026-03-19 18:21:57',
                'updated_at' => '2026-03-19 18:21:57',
            ),
            12 => 
            array (
                'id' => 13,
                'date' => '2026-12-16',
                'name' => 'Тәуелсіздік күні',
                'is_holiday' => 1,
                'created_at' => '2026-03-19 18:21:57',
                'updated_at' => '2026-03-19 18:21:57',
            ),
        ));
        
        
    }
}