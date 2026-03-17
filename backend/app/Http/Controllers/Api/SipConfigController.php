<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SipConfig;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class SipConfigController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $config = $request->user()->sipConfig;

        if (!$config) {
            return response()->json(['data' => null]);
        }

        return response()->json([
            'data' => [
                'id' => (string) $config->id,
                'userId' => (string) $config->user_id,
                'server' => $config->server,
                'username' => $config->username,
                'password' => $config->password,
                'port' => $config->port,
                'transport' => $config->transport,
                'isActive' => $config->is_active,
            ]
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'server' => ['required', 'string'],
            'username' => ['required', 'string'],
            'password' => ['nullable', 'string'],
            'port' => ['required', 'integer'],
            'transport' => ['required', 'in:ws,wss'],
            'isActive' => ['sometimes', 'boolean'],
        ]);

        // Map frontend camelCase to backend snake_case
        if (isset($data['isActive'])) {
            $data['is_active'] = $data['isActive'];
            unset($data['isActive']);
        }

        $config = SipConfig::updateOrCreate(
            ['user_id' => $request->user()->id],
            $data
        );

        return response()->json([
            'data' => [
                'id' => (string) $config->id,
                'userId' => (string) $config->user_id,
                'server' => $config->server,
                'username' => $config->username,
                'password' => $config->password,
                'port' => $config->port,
                'transport' => $config->transport,
                'isActive' => $config->is_active,
            ]
        ]);
    }
}
