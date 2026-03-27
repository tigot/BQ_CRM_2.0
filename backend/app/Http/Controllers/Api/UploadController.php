<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

final class UploadController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'max:50000'], // max 50 MB
        ]);

        $file = $request->file('file');
        
        // Generate a clean filename to avoid encoding issues
        $extension = $file->getClientOriginalExtension();
        $filename = Str::uuid()->toString() . '.' . $extension;

        // Save to storage/app/public/uploads
        $path = $file->storeAs('uploads', $filename, 'public');

        // Return the URL
        $url = asset('storage/' . $path);
        
        // Внутренний роут для WhatsApp сервиса через Docker DNS
        // Настраивается через INTERNAL_APP_URL (по умолчанию совпадает с APP_URL)
        $internalBase = rtrim(env('INTERNAL_APP_URL', config('app.url')), '/');
        $internalUrl  = $internalBase . '/storage/' . $path;

        return response()->json([
            'url'          => $url,
            'internal_url' => $internalUrl,
            'path' => $path,
        ], 201);
    }
}
