<?php

namespace App\Jobs;

use App\Models\Broadcast;
use App\Models\BroadcastRecipient;
use App\Services\WhatsAppService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class ProcessBroadcastRecipient implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(
        public BroadcastRecipient $recipient
    ) {}

    public function handle(WhatsAppService $waService): void
    {
        $broadcast = $this->recipient->broadcast;
        
        if ($broadcast->status !== 'processing') {
            return;
        }

        try {
            // "Smart" message randomization (adding invisible characters or varying ending tags)
            $personalizedMessage = $this->personalize($broadcast->message, $this->recipient->phone);
            
            $waService->sendMessage(
                (string) $broadcast->whatsapp_account_id,
                $this->recipient->phone,
                $personalizedMessage
            );

            $this->recipient->update([
                'status' => 'sent',
                'sent_at' => now(),
            ]);

        } catch (\Exception $e) {
            $this->recipient->update([
                'status' => 'failed',
                'error' => $e->getMessage(),
            ]);
            Log::error('Broadcast error:', [
                'recipient' => $this->recipient->id,
                'error' => $e->getMessage()
            ]);
        }

        // Handle next recipient if any
        $this->dispatchNext($broadcast);
    }

    private function personalize(string $text, string $phone): string
    {
        // Simple randomization to avoid spam filters
        $invisibleChar = "\u{200B}"; // Zero-width space
        $randomHash = substr(md5($phone . time()), 0, 4);
        
        return $text . str_repeat($invisibleChar, rand(1, 5)) . "\n[ref: " . $randomHash . "]";
    }

    private function dispatchNext(Broadcast $broadcast): void
    {
        $next = $broadcast->recipients()
            ->where('status', 'pending')
            ->first();

        if ($next) {
            $delay = rand($broadcast->min_interval, $broadcast->max_interval);
            self::dispatch($next)->delay(now()->addSeconds($delay));
        } else {
            $broadcast->update(['status' => 'completed']);
        }
    }
}
