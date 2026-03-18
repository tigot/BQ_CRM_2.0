<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

use Spatie\Permission\Traits\HasRoles;

final class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable, HasRoles;

    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'avatar',
        'phone',
        'is_active',
        'sip_enabled',
        'whatsapp_enabled',
        'pipeline_enabled',
        'broadcast_enabled',
        'clients_enabled',
        'agents_enabled',
        'dashboard_enabled',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
            'sip_enabled' => 'boolean',
            'whatsapp_enabled' => 'boolean',
            'pipeline_enabled' => 'boolean',
            'broadcast_enabled' => 'boolean',
            'clients_enabled' => 'boolean',
            'agents_enabled' => 'boolean',
            'dashboard_enabled' => 'boolean',
        ];
    }

    public function leads(): HasMany
    {
        return $this->hasMany(Lead::class, 'assigned_to');
    }

    public function clients(): HasMany
    {
        return $this->hasMany(Client::class, 'assigned_to');
    }

    public function deals(): HasMany
    {
        return $this->hasMany(Deal::class, 'assigned_to');
    }

    public function calls(): HasMany
    {
        return $this->hasMany(Call::class, 'manager_id');
    }

    public function sipConfig(): HasOne
    {
        return $this->hasOne(SipConfig::class);
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    public function isSupervisor(): bool
    {
        return in_array($this->role, ['admin', 'supervisor']);
    }
}
