<?php

namespace App\Console\Commands;

use App\Models\WeatherForecast;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;

class FetchWeather extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'app:fetch-weather';
    protected $description = 'Загрузить прогноз погоды для района BalQaragai';

    public function handle(): void
    {
        $this->info('Начинаю загрузку погоды с Open-Meteo...');

        // Координаты Астаны
        $lat = 51.17;
        $lon = 71.43;

        try {
            $response = Http::withoutVerifying()->get("https://api.open-meteo.com/v1/forecast", [
                'latitude' => $lat,
                'longitude' => $lon,
                'daily' => 'temperature_2m_max,temperature_2m_min,weathercode',
                'timezone' => 'auto',
                'forecast_days' => 7
            ]);

            if (!$response->successful()) {
                $this->error('Ошибка API: ' . $response->status());
                return;
            }

            $data = $response->json();
            $daily = $data['daily'];

            for ($i = 0; $i < count($daily['time']); $i++) {
                $date = $daily['time'][$i];
                $max = $daily['temperature_2m_max'][$i];
                $min = $daily['temperature_2m_min'][$i];
                $code = $daily['weathercode'][$i];

                $description = $this->getWmoDescription($code);

                WeatherForecast::updateOrCreate(
                    ['date' => $date],
                    [
                        'temp_min' => $min,
                        'temp_max' => $max,
                        'condition' => $description['condition'],
                        'description' => $description['text'],
                        'raw_data' => [
                            'weathercode' => $code,
                            'max' => $max,
                            'min' => $min
                        ]
                    ]
                );
            }

            $this->info('Прогноз погоды успешно обновлен на 7 дней.');

        } catch (\Exception $e) {
            $this->error('Ошибка: ' . $e->getMessage());
        }
    }

    private function getWmoDescription(int $code): array
    {
        // WMO Weather interpretation codes (WW)
        $codes = [
            0 => ['condition' => 'Clear', 'text' => 'Ясно'],
            1 => ['condition' => 'Mainly clear', 'text' => 'Преимущественно ясно'],
            2 => ['condition' => 'Partly cloudy', 'text' => 'Переменная облачность'],
            3 => ['condition' => 'Overcast', 'text' => 'Пасмурно'],
            45 => ['condition' => 'Fog', 'text' => 'Туман'],
            48 => ['condition' => 'Depositing rime fog', 'text' => 'Изморозь'],
            51 => ['condition' => 'Drizzle', 'text' => 'Легкая морось'],
            53 => ['condition' => 'Drizzle', 'text' => 'Умеренная морось'],
            55 => ['condition' => 'Drizzle', 'text' => 'Плотная морось'],
            61 => ['condition' => 'Rain', 'text' => 'Небольшой дождь'],
            63 => ['condition' => 'Rain', 'text' => 'Умеренный дождь'],
            65 => ['condition' => 'Rain', 'text' => 'Сильный дождь'],
            71 => ['condition' => 'Snow', 'text' => 'Небольшой снегопад'],
            73 => ['condition' => 'Snow', 'text' => 'Умеренный снегопад'],
            75 => ['condition' => 'Snow', 'text' => 'Сильный снегопад'],
            77 => ['condition' => 'Snow grains', 'text' => 'Снежные зерна'],
            80 => ['condition' => 'Rain showers', 'text' => 'Небольшой ливень'],
            81 => ['condition' => 'Rain showers', 'text' => 'Умеренный ливень'],
            82 => ['condition' => 'Rain showers', 'text' => 'Сильный ливень'],
            85 => ['condition' => 'Snow showers', 'text' => 'Небольшой снежный ливень'],
            86 => ['condition' => 'Snow showers', 'text' => 'Сильный снежный ливень'],
            95 => ['condition' => 'Thunderstorm', 'text' => 'Гроза'],
        ];

        return $codes[$code] ?? ['condition' => 'Unknown', 'text' => 'Неизвестно'];
    }
}
