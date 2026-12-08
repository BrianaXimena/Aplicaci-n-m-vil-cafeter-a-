<?php

use App\Exceptions\ReglaNegocioException;
use App\Http\Responses\ApiResponse;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Exceptions\ThrottleRequestsException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\HttpKernel\Exception\MethodNotAllowedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

$nombresModelos = [
    'App\Models\Aviso' => 'El aviso',
    'App\Models\Cliente' => 'El cliente',
    'App\Models\Producto' => 'El producto',
    'App\Models\Categoria' => 'La categoría',
    'App\Models\Pedido' => 'El pedido',
];

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // API sin estado basada en tokens Bearer (Sanctum); no redirigir a /login.
        $middleware->redirectGuestsTo(fn () => null);
    })
    ->withExceptions(function (Exceptions $exceptions) use ($nombresModelos): void {
        $esApi = fn (Request $r) => $r->is('api/*') || $r->expectsJson();

        $exceptions->shouldRenderJsonWhen(fn (Request $r) => $esApi($r));

        // No registrar en el log los errores esperados del cliente.
        $exceptions->dontReport([ReglaNegocioException::class]);

        $exceptions->render(function (ValidationException $e, Request $r) use ($esApi) {
            if ($esApi($r)) {
                return ApiResponse::error('Los datos proporcionados no son válidos. '.$e->validator->errors()->first(), 422, $e->errors());
            }
        });

        $exceptions->render(function (ReglaNegocioException $e, Request $r) use ($esApi) {
            if ($esApi($r)) {
                return ApiResponse::error($e->getMessage(), $e->getStatus(), $e->getData());
            }
        });

        $exceptions->render(function (AuthenticationException $e, Request $r) use ($esApi) {
            if ($esApi($r)) {
                return ApiResponse::error('No autenticado. Inicia sesión para continuar.', 401);
            }
        });

        $exceptions->render(function (NotFoundHttpException $e, Request $r) use ($esApi, $nombresModelos) {
            if ($esApi($r)) {
                $previa = $e->getPrevious();
                if ($previa instanceof ModelNotFoundException) {
                    $nombre = $nombresModelos[$previa->getModel()] ?? 'El registro';

                    return ApiResponse::error("{$nombre} solicitado no existe.", 404);
                }

                return ApiResponse::error('El recurso solicitado no existe.', 404);
            }
        });

        $exceptions->render(function (MethodNotAllowedHttpException $e, Request $r) use ($esApi) {
            if ($esApi($r)) {
                return ApiResponse::error('Método HTTP no permitido para esta ruta.', 405);
            }
        });

        $exceptions->render(function (ThrottleRequestsException $e, Request $r) use ($esApi) {
            if ($esApi($r)) {
                return ApiResponse::error('Demasiadas solicitudes. Intenta de nuevo en un momento.', 429);
            }
        });

        $exceptions->render(function (QueryException $e, Request $r) use ($esApi) {
            if ($esApi($r)) {
                Log::error('Error de base de datos', ['sql' => $e->getSql(), 'error' => $e->getMessage(), 'url' => $r->fullUrl()]);
                // 23000: violación de integridad (FK / unique)
                if ($e->getCode() === '23000') {
                    return ApiResponse::error('La operación viola la integridad de los datos relacionados.', 409);
                }

                return ApiResponse::error('Error al acceder a la base de datos.', 500);
            }
        });

        $exceptions->render(function (Throwable $e, Request $r) use ($esApi) {
            if (! $esApi($r)) {
                return null;
            }
            if ($e instanceof HttpExceptionInterface) {
                return ApiResponse::error($e->getMessage() ?: 'Error en la solicitud.', $e->getStatusCode());
            }
            Log::error('Error interno de la API', [
                'excepcion' => $e::class, 'mensaje' => $e->getMessage(),
                'archivo' => $e->getFile().':'.$e->getLine(), 'url' => $r->fullUrl(),
            ]);

            return ApiResponse::error(
                'Ocurrió un error interno en el servidor.',
                500,
                config('app.debug') ? ['detalle' => $e->getMessage()] : null
            );
        });
    })->create();
