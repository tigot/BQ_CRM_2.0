<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Conversation;
use App\Models\Lead;

class FixMissingLeads extends Command
{
    protected $signature = 'fix:missing-leads';
    protected $description = 'Создать лиды для диалогов, у которых нет привязанного лида';

    public function handle()
    {
        $conversations = Conversation::whereNull('lead_id')->get();

        $this->info("Найдено диалогов без лида: {$conversations->count()}");

        foreach ($conversations as $conv) {
            $lead = Lead::updateOrCreate(
                ['phone' => $conv->client_phone],
                [
                    'name' => $conv->client_name ?: 'Новый контакт',
                    'source' => 'whatsapp',
                    'status' => 'new',
                ]
            );

            $conv->update(['lead_id' => $lead->id]);

            $this->line("  ✓ Лид #{$lead->id} ({$lead->name}) привязан к диалогу #{$conv->id} ({$conv->client_phone})");
        }

        $this->info('Готово!');
    }
}
