<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Database\Eloquent\SoftDeletes;

final class Client extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'name', 'phone', 'email', 'company', 'address',
        'lead_id', 'assigned_to', 'total_deals', 'total_value', 'tags',
    ];

    protected function casts(): array
    {
        return [
            'tags' => 'array',
            'total_value' => 'decimal:2',
            'total_deals' => 'integer',
        ];
    }

    public function assignedUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class);
    }

    public function notes(): MorphMany
    {
        return $this->morphMany(Note::class, 'notable');
    }

    public function deals(): HasMany
    {
        return $this->hasMany(Deal::class);
    }

    public function conversations(): HasMany
    {
        return $this->hasMany(Conversation::class);
    }

    public function calls(): HasMany
    {
        return $this->hasMany(Call::class);
    }

    public function recalculateTotals(): void
    {
        $deals = $this->deals()->where('stage', 'closed_won')->get();
        $this->update([
            'total_deals' => $deals->count(),
            'total_value' => $deals->sum('value'),
        ]);
    }
}
