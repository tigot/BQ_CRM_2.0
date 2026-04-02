<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class CatalogItem extends Model
{
    protected $fillable = [
        'name', 'description', 'category',
        'images', 'tour_3d_url', 'website_url',
        'price_weekday', 'price_weekend',
        'capacity', 'features',
        'is_active', 'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'images' => 'array',
            'features' => 'array',
            'is_active' => 'boolean',
            'price_weekday' => 'decimal:2',
            'price_weekend' => 'decimal:2',
        ];
    }

    public function quickReplies(): HasMany
    {
        return $this->hasMany(QuickReply::class);
    }

    /**
     * Формирует текстовое описание для AI knowledge base
     */
    public function toAiKnowledge(): string
    {
        $info = "**{$this->name}** (категория: {$this->category})";

        if ($this->description) {
            $info .= "\n  Описание: {$this->description}";
        }
        if ($this->price_weekday || $this->price_weekend) {
            $info .= "\n  Цены: будни — " . number_format((float)$this->price_weekday, 0, '.', ' ') . " тг";
            $info .= ", выходные — " . number_format((float)$this->price_weekend, 0, '.', ' ') . " тг";
        }
        if ($this->capacity) {
            $info .= "\n  Вместимость: до {$this->capacity} человек";
        }
        if ($this->tour_3d_url) {
            $info .= "\n  3D-тур: {$this->tour_3d_url}";
        }
        if ($this->website_url) {
            $info .= "\n  Подробнее: {$this->website_url}";
        }
        if (!empty($this->features)) {
            $info .= "\n  Особенности: " . implode(', ', $this->features);
        }

        return $info;
    }
}
