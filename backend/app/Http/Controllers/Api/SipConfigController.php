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
        $user = $request->user();
        
        // Super Admin и Administrator всегда имеют доступ
        if (!$user->hasRole(['super_admin', 'administrator']) && !$user->sip_enabled) {
            return response()->json(['data' => null, 'message' => 'SIP звонки отключены администратором'], 403);
        }

        $config = $user->sipConfig;

        if (!$config) {
            return response()->json([
                'data' => [
                    'id' => '',
                    'userId' => (string) $user->id,
                    'server' => '',
                    'username' => '',
                    'password' => '',
                    'port' => 5060,
                    'transport' => 'ws',
                    'isActive' => false,
                ]
            ]);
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
        // Только Super Admin может изменять настройки телефонии
        if (!$request->user()->hasRole('super_admin')) {
            abort(403, 'Только Super Admin может изменять настройки телефонии');
        }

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
