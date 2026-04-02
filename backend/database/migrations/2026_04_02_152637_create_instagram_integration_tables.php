<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('instagram_accounts', function (Blueprint $table) {
            $table->id();
            $table->string('username')->unique();
            $table->string('password')->comment('Will be stored encrypted if possible');
            $table->string('name')->nullable();
            $table->boolean('is_active')->default(true);
            $table->boolean('is_ai_active')->default(false);
            $table->json('assigned_agent_ids')->nullable();
            $table->string('status')->default('disconnected'); // connected, disconnected, error
            $table->timestamps();
        });

        Schema::table('conversations', function (Blueprint $table) {
            // Make whatsapp_account_id nullable if it's an IG conversation
            $table->unsignedBigInteger('whatsapp_account_id')->nullable()->change();
            
            $table->unsignedBigInteger('instagram_account_id')->nullable()->after('whatsapp_account_id');
            $table->foreign('instagram_account_id')->references('id')->on('instagram_accounts')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('conversations', function (Blueprint $table) {
            $table->dropForeign(['instagram_account_id']);
            $table->dropColumn('instagram_account_id');
        });

        Schema::dropIfExists('instagram_accounts');
    }
};
