<?php
namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Lead;
use App\Models\Deal;

class FixMissingDeals extends Command
{
    protected $signature = 'fix:missing-deals';
    protected $description = 'Создать сделки для лидов, у которых их нет (особенно WhatsApp-диалоги)';

    public function handle()
    {
        $leads = Lead::doesntHave('deals')->get();

        $this->info("Найдено лидов без сделок: {$leads->count()}");

        foreach ($leads as $lead) {
            $deal = Deal::firstOrCreate(
                ['lead_id' => $lead->id],
                [
                    'title' => 'Диалог WhatsApp: ' . $lead->name,
                    'stage' => 'first_contact',
                    'value' => 0,
                    'assigned_to' => 1 // ID админа или дефолтного владельца
                ]
            );

            $this->line("  ✓ Сделка #{$deal->id} создана для лида #{$lead->id} ({$lead->name})");
        }

        $this->info('Готово!');
    }
}
