<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class WeatherForecastsTableSeeder extends Seeder
{

    /**
     * Auto generated seed file
     *
     * @return void
     */
    public function run()
    {
        

        \DB::table('weather_forecasts')->delete();
        
        \DB::table('weather_forecasts')->insert(array (
            0 => 
            array (
                'id' => 1,
                'date' => '2026-03-19',
                'temp_min' => -7.2,
                'temp_max' => -1.8,
                'condition' => 'Depositing rime fog',
                'description' => 'Изморозь',
                'raw_data' => '{"max": -1.8, "min": -7.2, "weathercode": 48}',
                'created_at' => '2026-03-19 18:21:05',
                'updated_at' => '2026-03-19 18:21:58',
            ),
            1 => 
            array (
                'id' => 2,
                'date' => '2026-03-20',
                'temp_min' => -9.9,
                'temp_max' => 0.6,
                'condition' => 'Clear',
                'description' => 'Ясно',
                'raw_data' => '{"max": 0.6, "min": -9.9, "weathercode": 0}',
                'created_at' => '2026-03-19 18:21:06',
                'updated_at' => '2026-03-19 18:21:58',
            ),
            2 => 
            array (
                'id' => 3,
                'date' => '2026-03-21',
                'temp_min' => -10.1,
                'temp_max' => 1.9,
                'condition' => 'Overcast',
                'description' => 'Пасмурно',
                'raw_data' => '{"max": 1.9, "min": -10.1, "weathercode": 3}',
                'created_at' => '2026-03-19 18:21:07',
                'updated_at' => '2026-03-19 18:21:58',
            ),
            3 => 
            array (
                'id' => 4,
                'date' => '2026-03-22',
                'temp_min' => -5.0,
                'temp_max' => 2.8,
                'condition' => 'Overcast',
                'description' => 'Пасмурно',
                'raw_data' => '{"max": 2.8, "min": -5, "weathercode": 3}',
                'created_at' => '2026-03-19 18:21:07',
                'updated_at' => '2026-03-19 18:21:58',
            ),
            4 => 
            array (
                'id' => 5,
                'date' => '2026-03-23',
                'temp_min' => -10.5,
                'temp_max' => 1.2,
                'condition' => 'Depositing rime fog',
                'description' => 'Изморозь',
                'raw_data' => '{"max": 1.2, "min": -10.5, "weathercode": 48}',
                'created_at' => '2026-03-19 18:21:08',
                'updated_at' => '2026-03-19 18:21:58',
            ),
            5 => 
            array (
                'id' => 6,
                'date' => '2026-03-24',
                'temp_min' => -9.5,
                'temp_max' => 2.4,
                'condition' => 'Mainly clear',
                'description' => 'Преимущественно ясно',
                'raw_data' => '{"max": 2.4, "min": -9.5, "weathercode": 1}',
                'created_at' => '2026-03-19 18:21:08',
                'updated_at' => '2026-03-19 18:21:58',
            ),
            6 => 
            array (
                'id' => 7,
                'date' => '2026-03-25',
                'temp_min' => -9.4,
                'temp_max' => 4.7,
                'condition' => 'Clear',
                'description' => 'Ясно',
                'raw_data' => '{"max": 4.7, "min": -9.4, "weathercode": 0}',
                'created_at' => '2026-03-19 18:21:08',
                'updated_at' => '2026-03-19 18:21:58',
            ),
        ));
        
        
    }
}