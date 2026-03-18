<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('whatsapp_enabled')->default(true)->after('sip_enabled');
            $table->boolean('pipeline_enabled')->default(true)->after('whatsapp_enabled');
            $table->boolean('broadcast_enabled')->default(true)->after('pipeline_enabled');
            $table->boolean('clients_enabled')->default(true)->after('broadcast_enabled');
            $table->boolean('agents_enabled')->default(true)->after('clients_enabled');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'whatsapp_enabled',
                'pipeline_enabled',
                'broadcast_enabled',
                'clients_enabled',
                'agents_enabled'
            ]);
        });
    }
};
