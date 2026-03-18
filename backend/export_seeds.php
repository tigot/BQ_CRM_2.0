<?php
require 'vendor/autoload.php';
$app = require_once 'bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

echo "/* ── AI Agents ─────────────────────────────────────────────────── */\n";
$agents = \App\Models\AIAgent::all();
foreach ($agents as $agent) {
    echo "AIAgent::create([\n";
    foreach ($agent->getAttributes() as $key => $val) {
        if (in_array($key, ['id', 'created_at', 'updated_at', 'deleted_at'])) continue;
        
        $value = $agent->{$key};
        if (is_array($value)) {
            $valStr = var_export($value, true);
            echo "    '$key' => $valStr,\n";
        } elseif (is_bool($value)) {
            echo "    '$key' => " . ($value ? 'true' : 'false') . ",\n";
        } elseif (is_numeric($value)) {
            echo "    '$key' => $value,\n";
        } elseif (is_null($value)) {
            echo "    '$key' => null,\n";
        } else {
            echo "    '$key' => '" . addslashes($value) . "',\n";
        }
    }
    echo "]);\n\n";
}

echo "/* ── SIP Configs ───────────────────────────────────────────────── */\n";
$sips = \App\Models\SipConfig::all();
foreach ($sips as $sip) {
    echo "SipConfig::create([\n";
    foreach ($sip->getAttributes() as $key => $val) {
        if (in_array($key, ['id', 'created_at', 'updated_at'])) continue;
        
        $value = $sip->{$key};
        if ($key === 'password') {
            $value = $sip->password; // decrypt
        }
        
        if (is_bool($value)) {
            echo "    '$key' => " . ($value ? 'true' : 'false') . ",\n";
        } elseif (is_numeric($value)) {
            echo "    '$key' => $value,\n";
        } elseif (is_null($value)) {
            echo "    '$key' => null,\n";
        } else {
            echo "    '$key' => '" . addslashes((string)$value) . "',\n";
        }
    }
    echo "]);\n\n";
}
