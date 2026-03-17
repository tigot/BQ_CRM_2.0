<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('messages', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('conversation_id');
            $table->foreign('conversation_id')->references('id')->on('conversations')->cascadeOnDelete();
            $table->text('content');
            $table->boolean('from_me')->default(false);
            $table->enum('sender', ['client', 'manager', 'ai'])->default('client');
            $table->string('sender_name')->nullable();
            $table->unsignedBigInteger('agent_id')->nullable();
            $table->foreign('agent_id')->references('id')->on('ai_agents')->nullOnDelete();
            $table->unsignedBigInteger('manager_id')->nullable();
            $table->foreign('manager_id')->references('id')->on('users')->nullOnDelete();
            $table->string('whatsapp_msg_id')->nullable()->unique(); // ID из WhatsApp
            $table->enum('status', ['sent', 'delivered', 'read'])->default('sent');
            $table->string('media_url')->nullable();
            $table->enum('media_type', ['image', 'video', 'audio', 'document'])->nullable();
            $table->timestamp('timestamp')->useCurrent();
            $table->timestamps();

            $table->index('conversation_id');
            $table->index('timestamp');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('messages');
    }
};
