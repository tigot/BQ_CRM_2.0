<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class AiMemoriesTableSeeder extends Seeder
{

    /**
     * Auto generated seed file
     *
     * @return void
     */
    public function run()
    {
        

        \DB::table('ai_memories')->delete();
        
        \DB::table('ai_memories')->insert(array (
            0 => 
            array (
                'id' => 1,
                'key' => 'manual_1773929123',
                'content' => '24 и 25 марта 2026 считаются выходными днями',
                'category' => 'manual',
                'is_verified' => 1,
                'created_at' => '2026-03-19 19:05:23',
                'updated_at' => '2026-03-19 19:05:23',
            ),
            1 => 
            array (
                'id' => 2,
                'key' => 'manual_1773929550',
                'content' => '24 и 25 марта 2026 считаются выходными днями и цены будут как выходные дни',
                'category' => 'manual',
                'is_verified' => 1,
                'created_at' => '2026-03-19 19:12:30',
                'updated_at' => '2026-03-19 19:12:30',
            ),
            2 => 
            array (
                'id' => 3,
                'key' => 'manual_1773929641',
                'content' => 'так же на праздники у нас будут мероприятия 21 марта в зоне Манежа и с 22 и 23 марта в зоне этноаул, начало в 13:00, будет Садак ату, Наурыз коже, Плов, Шашлыки и 22 на леваде будет Кокпар игры',
                'category' => 'manual',
                'is_verified' => 1,
                'created_at' => '2026-03-19 19:14:01',
                'updated_at' => '2026-03-19 19:14:01',
            ),
        ));
        
        
    }
}