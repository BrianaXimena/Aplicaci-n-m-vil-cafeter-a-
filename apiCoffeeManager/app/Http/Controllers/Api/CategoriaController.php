<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ReglaNegocioException;
use App\Http\Controllers\Controller;
use App\Http\Requests\CategoriaRequest;
use App\Http\Resources\CategoriaResource;
use App\Http\Responses\ApiResponse;
use App\Models\Categoria;
use App\Models\Producto;
use Illuminate\Http\JsonResponse;

class CategoriaController extends Controller
{
    /** Las categorías son pocas: se devuelven completas (para selects y filtros). */
    public function index(): JsonResponse
    {
        return ApiResponse::success(
            CategoriaResource::collection(Categoria::withCount('productos')->orderBy('nombre')->get())->resolve(),
            'Listado de categorías'
        );
    }

    public function store(CategoriaRequest $request): JsonResponse
    {
        $categoria = Categoria::create($request->validated());

        return ApiResponse::created(new CategoriaResource($categoria->fresh()), 'Categoría registrada correctamente');
    }

    public function show(Categoria $categoria): JsonResponse
    {
        return ApiResponse::success(new CategoriaResource($categoria->loadCount('productos')), 'Detalle de la categoría');
    }

    public function update(CategoriaRequest $request, Categoria $categoria): JsonResponse
    {
        $categoria->update($request->validated());

        return ApiResponse::success(new CategoriaResource($categoria), 'Categoría actualizada correctamente');
    }

    public function destroy(Categoria $categoria): JsonResponse
    {
        if (Producto::withTrashed()->where('categoria_id', $categoria->id)->exists()) {
            throw new ReglaNegocioException('No se puede eliminar la categoría porque tiene productos asociados.');
        }
        $categoria->delete();

        return ApiResponse::success(null, 'Categoría eliminada correctamente');
    }
}
