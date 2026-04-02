<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class InstagramAccount extends Model
{
    protected $fillable = [
        'username',
        'password',
        'name',
        'is_active',
        'is_ai_active',
        'assigned_agent_ids',
        'status',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'is_ai_active' => 'boolean',
        'assigned_agent_ids' => 'array',
        'password' => 'encrypted',
    ];

    protected $hidden = [
        'password',
    ];

    public function conversations(): HasMany
    {
        return $this->hasMany(Conversation::class, 'instagram_account_id');
    }
}
