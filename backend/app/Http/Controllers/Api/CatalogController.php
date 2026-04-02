<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CatalogItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

final class CatalogController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = CatalogItem::query()->orderBy('sort_order');

        if ($category = $request->query('category')) {
            $query->where('category', $category);
        }
        if ($request->query('active_only')) {
            $query->where('is_active', true);
        }

        return response()->json($query->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'category' => 'required|in:cottage,restaurant,activity,service',
            'tour_3d_url' => 'nullable|url|max:500',
            'website_url' => 'nullable|url|max:500',
            'price_weekday' => 'nullable|numeric|min:0',
            'price_weekend' => 'nullable|numeric|min:0',
            'capacity' => 'nullable|integer|min:1',
            'features' => 'nullable|array',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ]);

        // Обработка загруженных картинок
        $images = $this->handleImageUploads($request);
        if (!empty($images)) {
            $data['images'] = $images;
        }

        $item = CatalogItem::create($data);
        return response()->json($item, 201);
    }

    public function show(CatalogItem $catalogItem): JsonResponse
    {
        return response()->json($catalogItem);
    }

    public function update(Request $request, CatalogItem $catalogItem): JsonResponse
    {
        $data = $request->validate([
            'name' => 'sometimes|string|max:255',
            'description' => 'nullable|string',
            'category' => 'sometimes|in:cottage,restaurant,activity,service',
            'tour_3d_url' => 'nullable|url|max:500',
            'website_url' => 'nullable|url|max:500',
            'price_weekday' => 'nullable|numeric|min:0',
            'price_weekend' => 'nullable|numeric|min:0',
            'capacity' => 'nullable|integer|min:1',
            'features' => 'nullable|array',
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ]);

        // Загрузка новых картинок (дополнение к существующим)
        $newImages = $this->handleImageUploads($request);
        if (!empty($newImages)) {
            $existing = $catalogItem->images ?? [];
            $data['images'] = array_merge($existing, $newImages);
        }

        // Удаление картинок по индексу
        if ($request->has('remove_images')) {
            $indices = $request->input('remove_images', []);
            $current = $catalogItem->images ?? [];
            foreach ($indices as $idx) {
                if (isset($current[$idx])) {
                    Storage::disk('public')->delete($current[$idx]);
                    unset($current[$idx]);
                }
            }
            $data['images'] = array_values($current);
        }

        $catalogItem->update($data);
        return response()->json($catalogItem->fresh());
    }

    public function destroy(CatalogItem $catalogItem): JsonResponse
    {
        // Удаление файлов картинок
        foreach ($catalogItem->images ?? [] as $path) {
            Storage::disk('public')->delete($path);
        }
        $catalogItem->delete();
        return response()->json(['message' => 'Удалено']);
    }

    /**
     * Загрузка картинок из запроса
     */
    private function handleImageUploads(Request $request): array
    {
        $images = [];
        if ($request->hasFile('images')) {
            foreach ($request->file('images') as $file) {
                $path = $file->store('catalog', 'public');
                $images[] = $path;
            }
        }
        return $images;
    }
}
