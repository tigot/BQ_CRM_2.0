<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Services\KcellService;

class KcellSyncHistory extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'kcell:sync {--period=today} {--start=} {--end=}';
    protected $description = 'Sync call history from Kcell VATS';

    public function handle(KcellService $kcellService)
    {
        $this->info('Starting Kcell sync...');
        
        $params = [];
        if ($this->option('start')) $params['start'] = $this->option('start');
        if ($this->option('end')) $params['end'] = $this->option('end');
        if (!$this->option('start') && !$this->option('end')) {
            $params['period'] = $this->option('period');
        }

        $count = $kcellService->syncRecentCalls($params);
        
        $this->info("Successfully synced {$count} calls.");
    }
}
