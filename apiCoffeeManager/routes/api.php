<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\AvisoController;
use App\Http\Controllers\Api\CategoriaController;
use App\Http\Controllers\Api\ClienteController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\PedidoController;
use App\Http\Controllers\Api\ProductoController;
use App\Http\Responses\ApiResponse;
use Illuminate\Support\Facades\Route;

/*
| API REST de Coffee Manager — prefijo /api
*/

Route::get('/estado', fn () => ApiResponse::success([
    'aplicacion' => config('app.name'),
    'version' => app()->version(),
    'hora' => now()->toIso8601String(),
], 'API de Coffee Manager en línea'));

Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    Route::get('/dashboard', DashboardController::class);

    Route::apiResource('avisos', AvisoController::class)->parameters(['avisos' => 'aviso']);
    Route::apiResource('clientes', ClienteController::class)->parameters(['clientes' => 'cliente']);
    Route::apiResource('categorias', CategoriaController::class)->parameters(['categorias' => 'categoria']);

    Route::patch('productos/{producto}/existencias', [ProductoController::class, 'existencias']);
    Route::apiResource('productos', ProductoController::class)->parameters(['productos' => 'producto']);

    Route::prefix('pedidos/{pedido}')->controller(PedidoController::class)->group(function () {
        Route::get('detalles', 'detalles');
        Route::post('confirmar', 'confirmar');
        Route::post('listo', 'listo');
        Route::post('entregar', 'entregar');
        Route::post('cancelar', 'cancelar');
        Route::patch('estado', 'estado');
    });
    Route::apiResource('pedidos', PedidoController::class)->parameters(['pedidos' => 'pedido']);
});
