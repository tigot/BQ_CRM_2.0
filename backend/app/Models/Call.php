<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class Call extends Model
{
    protected $fillable = [
        'phone', 'client_id', 'client_name', 'lead_id',
        'direction', 'status', 'duration', 'recording_url',
        'notes', 'manager_id', 'sip_call_id', 'started_at', 'ended_at',
    ];

    protected $appends = ['duration_formatted', 'recording_url_full'];

    protected function casts(): array
    {
        return [
            'started_at' => 'datetime',
            'ended_at' => 'datetime',
            'duration' => 'integer',
        ];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class);
    }

    public function manager(): BelongsTo
    {
        return $this->belongsTo(User::class, 'manager_id');
    }

    public function getDurationFormattedAttribute(): string
    {
        if (!$this->duration) return '00:00';
        $minutes = intdiv($this->duration, 60);
        $seconds = $this->duration % 60;
        return sprintf('%02d:%02d', $minutes, $seconds);
    }

    public function getRecordingUrlFullAttribute(): ?string
    {
        return $this->recording_url;
    }
}
