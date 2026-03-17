<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ai_agents', function (Blueprint $table): void {
            $table->id();
            $table->string('name');
            $table->string('description')->nullable();
            $table->string('role');
            $table->text('system_prompt');
            $table->json('knowledge_base')->nullable();
            $table->json('triggers')->nullable();
            $table->boolean('is_active')->default(true);
            $table->json('assigned_whatsapp_ids')->nullable();
            $table->integer('response_delay')->default(1500); // ms
            $table->string('model')->default('gpt-4o-mini');
            $table->integer('max_context_messages')->default(10);
            $table->softDeletes();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_agents');
    }
};
