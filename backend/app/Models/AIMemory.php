<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AIMemory extends Model
{
    use HasFactory;

    protected $table = 'ai_memories';

    protected $fillable = ['key', 'content', 'category', 'is_verified'];

    protected $casts = [
        'is_verified' => 'boolean',
    ];
}
