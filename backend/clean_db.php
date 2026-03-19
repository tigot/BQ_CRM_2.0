<?php

require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';

$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\DB;
use App\Models\Message;
use App\Models\Conversation;
use App\Models\Lead;
use App\Models\Note;
use App\Models\Client;
use App\Models\Deal;

echo "Cleaning up database...\n";

DB::statement('SET FOREIGN_KEY_CHECKS=0');

Message::truncate();
Conversation::truncate();
Deal::truncate();
Client::truncate();
Lead::truncate();
Note::truncate();
Lead::truncate();

DB::statement('SET FOREIGN_KEY_CHECKS=1');

echo "Database cleaned up successfully!\n";
