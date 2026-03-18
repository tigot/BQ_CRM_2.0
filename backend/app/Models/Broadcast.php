<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Broadcast extends Model
{
    protected $fillable = ['name', 'message', 'min_interval', 'max_interval', 'status', 'whatsapp_account_id'];

    public function recipients(): HasMany
    {
        return $this->hasMany(BroadcastRecipient::class);
    }

    public function whatsappAccount(): BelongsTo
    {
        return $this->belongsTo(WhatsAppAccount::class);
    }

    public function stats(): array
    {
        $total = $this->recipients()->count();
        $sentRecipients = $this->recipients()->where('status', 'sent')->get();
        $sent = $sentRecipients->count();
        $failed = $this->recipients()->where('status', 'failed')->count();
        $pending = $this->recipients()->where('status', 'pending')->count();

        // Calculate replies (phones that messaged back after broadcast creation)
        $phones = $sentRecipients->pluck('phone')->toArray();
        $replies = \App\Models\Conversation::whereIn('client_phone', $phones)
            ->whereHas('messages', function($q) {
                $q->where('from_me', false)
                  ->where('created_at', '>', $this->created_at);
            })
            ->count();

        return [
            'total' => $total,
            'sent' => $sent,
            'failed' => $failed,
            'pending' => $pending,
            'replies' => $replies,
            'progress' => $total > 0 ? round(($sent / $total) * 100) : 0,
        ];
    }
}
