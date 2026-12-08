<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Resources\UserResource;
use App\Http\Responses\ApiResponse;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function login(LoginRequest $request): JsonResponse
    {
        $user = User::where('email', $request->email)->first();

        if (! $user || ! Hash::check($request->password, $user->password)) {
            return ApiResponse::error('Las credenciales proporcionadas son incorrectas.', 401);
        }

        $token = $user->createToken($request->userAgent() ?: 'app-coffee-manager')->plainTextToken;

        return ApiResponse::success([
            'token' => $token,
            'tipo' => 'Bearer',
            'usuario' => new UserResource($user),
        ], 'Bienvenido a Coffee Manager');
    }

    public function me(Request $request): JsonResponse
    {
        return ApiResponse::success(new UserResource($request->user()), 'Usuario autenticado');
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return ApiResponse::success(null, 'Sesión cerrada correctamente');
    }
}
