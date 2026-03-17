<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('calls', function (Blueprint $table): void {
            $table->id();
            $table->string('phone');
            $table->unsignedBigInteger('client_id')->nullable();
            $table->foreign('client_id')->references('id')->on('clients')->nullOnDelete();
            $table->string('client_name')->nullable();
            $table->unsignedBigInteger('lead_id')->nullable();
            $table->foreign('lead_id')->references('id')->on('leads')->nullOnDelete();
            $table->enum('direction', ['inbound', 'outbound'])->default('inbound');
            $table->enum('status', ['ringing', 'active', 'ended', 'missed', 'rejected'])->default('ringing');
            $table->integer('duration')->nullable(); // секунды
            $table->string('recording_url')->nullable();
            $table->text('notes')->nullable();
            $table->unsignedBigInteger('manager_id');
            $table->foreign('manager_id')->references('id')->on('users');
            $table->string('sip_call_id')->nullable();
            $table->timestamp('started_at')->useCurrent();
            $table->timestamp('ended_at')->nullable();
            $table->timestamps();
        });

        Schema::create('sip_configs', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('user_id')->unique();
            $table->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
            $table->string('server');
            $table->string('username');
            $table->text('password'); // encrypted
            $table->integer('port')->default(5060);
            $table->enum('transport', ['ws', 'wss'])->default('wss');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sip_configs');
        Schema::dropIfExists('calls');
    }
};
