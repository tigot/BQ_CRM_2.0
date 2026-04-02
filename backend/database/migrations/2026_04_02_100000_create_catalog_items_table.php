<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('catalog_items', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->text('description')->nullable();
            $table->enum('category', ['cottage', 'restaurant', 'activity', 'service'])->default('cottage');
            $table->json('images')->nullable();           // массив URL картинок
            $table->string('tour_3d_url')->nullable();    // ссылка на 3D тур
            $table->string('website_url')->nullable();    // ссылка на сайт
            $table->decimal('price_weekday', 12, 2)->nullable();
            $table->decimal('price_weekend', 12, 2)->nullable();
            $table->integer('capacity')->nullable();      // вместимость
            $table->json('features')->nullable();         // доп. характеристики
            $table->boolean('is_active')->default(true);
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('catalog_items');
    }
};
