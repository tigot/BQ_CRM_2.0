<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Gate;
use Spatie\Permission\Models\Role;

class UserController extends Controller
{
    public function index(): JsonResponse
    {
        Gate::authorize('users_manage.view');
        
        $users = User::with('roles')->get();
        return response()->json(['data' => $users]);
    }

    public function store(Request $request): JsonResponse
    {
        Gate::authorize('users_manage.create');

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'phone' => ['nullable', 'string'],
            'role_name' => ['required', 'exists:roles,name'],
            'sip_enabled' => ['required', 'boolean'],
            'whatsapp_enabled' => ['required', 'boolean'],
            'pipeline_enabled' => ['required', 'boolean'],
            'broadcast_enabled' => ['required', 'boolean'],
            'clients_enabled' => ['required', 'boolean'],
            'agents_enabled' => ['required', 'boolean'],
            'dashboard_enabled' => ['required', 'boolean'],
        ]);

        // Запрет Администратору создавать Super Admin
        if ($data['role_name'] === 'super_admin' && !$request->user()->hasRole('super_admin')) {
            return response()->json(['error' => 'Только Super Admin может назначать эту роль'], 403);
        }

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'phone' => $data['phone'] ?? null,
            'is_active' => true,
            'sip_enabled' => $data['sip_enabled'],
            'whatsapp_enabled' => $data['whatsapp_enabled'],
            'pipeline_enabled' => $data['pipeline_enabled'],
            'broadcast_enabled' => $data['broadcast_enabled'],
            'clients_enabled' => $data['clients_enabled'],
            'agents_enabled' => $data['agents_enabled'],
            'dashboard_enabled' => $data['dashboard_enabled'],
        ]);

        $user->assignRole($data['role_name']);

        return response()->json(['data' => $user->load('roles')], 201);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        Gate::authorize('users_manage.edit');

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'email' => ['sometimes', 'email', 'unique:users,email,' . $user->id],
            'password' => ['nullable', 'string', 'min:8'],
            'phone' => ['nullable', 'string'],
            'role_name' => ['sometimes', 'exists:roles,name'],
            'is_active' => ['sometimes', 'boolean'],
            'sip_enabled' => ['sometimes', 'boolean'],
            'whatsapp_enabled' => ['sometimes', 'boolean'],
            'pipeline_enabled' => ['sometimes', 'boolean'],
            'broadcast_enabled' => ['sometimes', 'boolean'],
            'clients_enabled' => ['sometimes', 'boolean'],
            'agents_enabled' => ['sometimes', 'boolean'],
            'dashboard_enabled' => ['sometimes', 'boolean'],
        ]);

        if (isset($data['password']) && !empty($data['password'])) {
            $data['password'] = Hash::make($data['password']);
        } else {
            unset($data['password']);
        }

        // Запрет редактировать Super Admin если ты не Super Admin
        if ($user->hasRole('super_admin') && !$request->user()->hasRole('super_admin')) {
            return response()->json(['error' => 'Вы не можете редактировать Super Admin'], 403);
        }

        // Запрет Администратору менять роль на Super Admin
        if (isset($data['role_name']) && $data['role_name'] === 'super_admin' && !$request->user()->hasRole('super_admin')) {
            return response()->json(['error' => 'Только Super Admin может назначать эту роль'], 403);
        }

        $user->update($data);

        if (isset($data['role_name'])) {
            $user->syncRoles([$data['role_name']]);
        }

        return response()->json(['data' => $user->load('roles')]);
    }

    public function toggleBlock(Request $request, User $user): JsonResponse
    {
        Gate::authorize('users.block');

        if ($user->hasRole('super_admin') && !$request->user()->hasRole('super_admin')) {
            return response()->json(['error' => 'Нельзя заблокировать Super Admin'], 403);
        }

        $user->update(['is_active' => !$user->is_active]);

        $status = $user->is_active ? 'разблокирован' : 'заблокирован';
        return response()->json(['message' => "Пользователь {$status}"]);
    }

    public function getRoles(): JsonResponse
    {
        $roles = Role::all();
        return response()->json(['data' => $roles]);
    }
}
