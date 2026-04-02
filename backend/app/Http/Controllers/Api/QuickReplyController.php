<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\QuickReply;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

final class QuickReplyController extends Controller
{
    public function index(): JsonResponse
    {
        $replies = QuickReply::with('catalogItem')
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get();

        return response()->json($replies);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => 'required|string|max:255',
            'content' => 'required|string',
            'catalog_item_id' => 'nullable|exists:catalog_items,id',
            'shortcut' => 'nullable|string|max:50',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ]);

        $images = [];
        if ($request->hasFile('images')) {
            foreach ($request->file('images') as $file) {
                $images[] = $file->store('quick_replies', 'public');
            }
        }
        $data['images'] = $images;

        $reply = QuickReply::create($data);
        return response()->json($reply->load('catalogItem'), 201);
    }

    public function update(Request $request, QuickReply $quickReply): JsonResponse
    {
        $data = $request->validate([
            'title' => 'sometimes|string|max:255',
            'content' => 'sometimes|string',
            'catalog_item_id' => 'nullable|exists:catalog_items,id',
            'shortcut' => 'nullable|string|max:50',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ]);

        if ($request->hasFile('images')) {
            $images = $quickReply->images ?? [];
            foreach ($request->file('images') as $file) {
                $images[] = $file->store('quick_replies', 'public');
            }
            $data['images'] = $images;
        }

        $quickReply->update($data);
        return response()->json($quickReply->fresh()->load('catalogItem'));
    }

    public function destroy(QuickReply $quickReply): JsonResponse
    {
        foreach ($quickReply->images ?? [] as $path) {
            Storage::disk('public')->delete($path);
        }
        $quickReply->delete();
        return response()->json(['message' => 'Удалено']);
    }
}
