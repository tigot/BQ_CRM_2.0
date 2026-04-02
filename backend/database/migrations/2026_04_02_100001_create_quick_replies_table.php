<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('quick_replies', function (Blueprint $table) {
            $table->id();
            $table->string('title');                      // краткое название шаблона
            $table->text('content');                       // текст сообщения
            $table->foreignId('catalog_item_id')          // привязка к элементу каталога
                  ->nullable()
                  ->constrained('catalog_items')
                  ->nullOnDelete();
            $table->json('images')->nullable();            // доп. картинки
            $table->string('shortcut')->nullable();        // быстрый ввод: /price, /tour
            $table->boolean('is_active')->default(true);
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('quick_replies');
    }
};
