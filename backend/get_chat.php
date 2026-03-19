<?php
require __DIR__ . '/vendor/autoload.php';
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Message;
use App\Models\Conversation;

$phone = '77755222922';
$conv = Conversation::where('client_phone', 'like', "%$phone%")->first();

if (!$conv) {
    echo "Conversation not found for $phone\n";
    exit;
}

echo "Conversation ID: {$conv->id} (Client: {$conv->client_name})\n\n";

$messages = Message::where('conversation_id', $conv->id)->orderBy('timestamp')->get();

foreach($messages as $m) {
    $sender = $m->from_me ? "AI/Staff" : "Client";
    echo "[$sender] ({$m->sender_name}) : {$m->content}\n";
}
