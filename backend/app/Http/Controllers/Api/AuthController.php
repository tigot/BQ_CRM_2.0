<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

final class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $request->email)
            ->where('is_active', true)
            ->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Неверные учётные данные.'],
            ]);
        }

        // Revoke old tokens
        $user->tokens()->delete();

        $token = $user->createToken('crm-token', ['*'], now()->addDays(30))->plainTextToken;

        return response()->json([
            'user' => [
                'id' => (string) $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role ?? ($user->roles->first()?->name ?? 'manager'),
                'avatar' => $user->avatar,
                'phone' => $user->phone,
                'is_active' => (bool) $user->is_active,
                'sip_enabled' => (bool) $user->sip_enabled,
                'whatsapp_enabled' => (bool) $user->whatsapp_enabled,
                'pipeline_enabled' => (bool) $user->pipeline_enabled,
                'broadcast_enabled' => (bool) $user->broadcast_enabled,
                'clients_enabled' => (bool) $user->clients_enabled,
                'agents_enabled' => (bool) $user->agents_enabled,
                'dashboard_enabled' => (bool) $user->dashboard_enabled,
                'createdAt' => $user->created_at->toISOString(),
            ],
            'token' => $token,
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Выход выполнен успешно']);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();
        return response()->json([
            'id' => (string) $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role ?? ($user->roles->first()?->name ?? 'manager'),
            'avatar' => $user->avatar,
            'phone' => $user->phone,
            'is_active' => (bool) $user->is_active,
            'sip_enabled' => (bool) $user->sip_enabled,
            'whatsapp_enabled' => (bool) $user->whatsapp_enabled,
            'pipeline_enabled' => (bool) $user->pipeline_enabled,
            'broadcast_enabled' => (bool) $user->broadcast_enabled,
            'clients_enabled' => (bool) $user->clients_enabled,
            'agents_enabled' => (bool) $user->agents_enabled,
            'dashboard_enabled' => (bool) $user->dashboard_enabled,
            'createdAt' => $user->created_at->toISOString(),
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'phone' => ['sometimes', 'nullable', 'string'],
            'password' => ['sometimes', 'string', 'min:6', 'confirmed'],
        ]);

        if (isset($data['password'])) {
            $data['password'] = Hash::make($data['password']);
        }

        $user->update($data);

        return response()->json([
            'id' => (string) $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'phone' => $user->phone,
        ]);
    }
}
