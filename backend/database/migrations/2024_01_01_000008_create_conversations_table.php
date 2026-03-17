<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('conversations', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('whatsapp_account_id');
            $table->foreign('whatsapp_account_id')->references('id')->on('whatsapp_accounts')->cascadeOnDelete();
            $table->string('client_phone');
            $table->string('client_name')->nullable();
            $table->unsignedBigInteger('client_id')->nullable();
            $table->foreign('client_id')->references('id')->on('clients')->nullOnDelete();
            $table->unsignedBigInteger('lead_id')->nullable();
            $table->foreign('lead_id')->references('id')->on('leads')->nullOnDelete();
            $table->enum('handled_by', ['ai', 'manager'])->default('ai');
            $table->unsignedBigInteger('current_agent_id')->nullable();
            $table->foreign('current_agent_id')->references('id')->on('ai_agents')->nullOnDelete();
            $table->unsignedBigInteger('assigned_manager_id')->nullable();
            $table->foreign('assigned_manager_id')->references('id')->on('users')->nullOnDelete();
            $table->text('last_message')->nullable();
            $table->timestamp('last_message_at')->nullable();
            $table->integer('unread_count')->default(0);
            $table->enum('status', ['active', 'waiting', 'resolved'])->default('active');
            $table->timestamps();

            $table->index(['whatsapp_account_id', 'client_phone']);
            $table->index('status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('conversations');
    }
};
