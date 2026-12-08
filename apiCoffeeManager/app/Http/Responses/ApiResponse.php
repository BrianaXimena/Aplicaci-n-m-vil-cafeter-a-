<?php

namespace App\Http\Responses;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Pagination\LengthAwarePaginator;

/**
 * Estructura uniforme de todas las respuestas de la API:
 * { "message": string, "statusCode": int, "error": bool, "data": mixed }
 */
class ApiResponse
{
    public static function success(mixed $data = null, string $message = 'Operación realizada correctamente', int $status = 200): JsonResponse
    {
        if ($data instanceof JsonResource) {
            $data = $data->resolve(request());
        }

        return response()->json([
            'message' => $message,
            'statusCode' => $status,
            'error' => false,
            'data' => $data,
        ], $status);
    }

    public static function created(mixed $data = null, string $message = 'Registro creado correctamente'): JsonResponse
    {
        return self::success($data, $message, 201);
    }

    /**
     * Listado paginado: data = { items: [...], pagination: {...} }
     *
     * @param  class-string<JsonResource>  $resource
     */
    public static function paginated(LengthAwarePaginator $paginator, string $resource, string $message = 'Listado obtenido correctamente'): JsonResponse
    {
        return self::success([
            'items' => $resource::collection($paginator->getCollection())->resolve(request()),
            'pagination' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
        ], $message);
    }

    public static function error(string $message, int $status = 500, mixed $data = null): JsonResponse
    {
        return response()->json([
            'message' => $message,
            'statusCode' => $status,
            'error' => true,
            'data' => $data,
        ], $status);
    }
}
