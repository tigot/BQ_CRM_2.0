<?php

namespace App\Console\Commands;

use App\Models\Holiday;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;

class SyncHolidays extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'app:sync-holidays';
    protected $description = 'Загрузить праздничные дни с egov.kz';

    public function handle(): void
    {
        $this->info('Синхронизация праздников Казахстана через nager.date API...');

        try {
            $year = date('Y');
            $url = "https://date.nager.at/api/v3/PublicHolidays/{$year}/KZ";
            $response = Http::withoutVerifying()->get($url);

            if (!$response->successful()) {
                $this->error('Ошибка API: ' . $response->status());
                return;
            }

            $holidays = $response->json();
            $foundCount = 0;

            foreach ($holidays as $h) {
                Holiday::updateOrCreate(
                    ['date' => $h['date']],
                    [
                        'name' => $h['localName'], 
                        'is_holiday' => true
                    ]
                );
                $foundCount++;
            }

            $this->info("Синхронизация завершена. Праздников на {$year} год обновлено: {$foundCount}");

        } catch (\Exception $e) {
            $this->error('Ошибка: ' . $e->getMessage());
        }
    }
}
