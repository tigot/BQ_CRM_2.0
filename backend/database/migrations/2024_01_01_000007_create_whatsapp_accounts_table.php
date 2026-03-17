<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('whatsapp_accounts', function (Blueprint $table): void {
            $table->id();
            $table->string('phone')->unique();
            $table->string('name');
            $table->enum('status', ['connected', 'disconnected', 'connecting', 'qr_required'])->default('disconnected');
            $table->text('qr_code')->nullable();
            $table->longText('session_data')->nullable(); // encrypted
            $table->json('assigned_agent_ids')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('whatsapp_accounts');
    }
};
