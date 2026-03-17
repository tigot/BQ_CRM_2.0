<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ClearWhatsApp extends Command
{
    protected $signature = 'wa:clear';
    protected $description = 'Очистить все WhatsApp аккаунты, разговоры и сообщения';

    public function handle(): void
    {
        if (!$this->confirm('Удалить ВСЕ WhatsApp аккаунты, разговоры и сообщения?')) {
            $this->info('Отменено.');
            return;
        }

        DB::statement('SET FOREIGN_KEY_CHECKS=0');
        $msgs = DB::table('messages')->delete();
        $convs = DB::table('conversations')->delete();
        $wa = DB::table('whatsapp_accounts')->delete();
        DB::statement('SET FOREIGN_KEY_CHECKS=1');

        $this->info("✅ Удалено сообщений: {$msgs}");
        $this->info("✅ Удалено разговоров: {$convs}");
        $this->info("✅ Удалено WA аккаунтов: {$wa}");
    }
}
