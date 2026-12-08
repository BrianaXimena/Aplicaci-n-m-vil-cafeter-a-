<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AvisoRequest;
use App\Http\Resources\AvisoResource;
use App\Http\Responses\ApiResponse;
use App\Models\Actividad;
use App\Models\Aviso;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AvisoController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $avisos = Aviso::query()
            ->when($request->filled('buscar'), fn ($q) => $q->where(fn ($w) => $w
                ->where('titulo', 'like', "%{$request->buscar}%")
                ->orWhere('descripcion', 'like', "%{$request->buscar}%")))
            ->when($request->filled('tipo'), fn ($q) => $q->where('tipo', $request->tipo))
            ->when($request->filled('activo'), fn ($q) => $q->where('activo', $request->boolean('activo')))
            ->orderBy('fecha', $request->input('orden') === 'asc' ? 'asc' : 'desc')
            ->orderByDesc('id')
            ->paginate($this->porPagina($request));

        return ApiResponse::paginated($avisos, AvisoResource::class, 'Listado de avisos');
    }

    public function store(AvisoRequest $request): JsonResponse
    {
        $aviso = Aviso::create($request->validated());
        $tipo = $aviso->tipo === 'promocion' ? 'la promoción' : 'el aviso';
        Actividad::registrar('avisos', 'crear', "Se publicó {$tipo} \"{$aviso->titulo}\"", 'megaphone-outline');

        return ApiResponse::created(new AvisoResource($aviso->fresh()), 'Aviso registrado correctamente');
    }

    public function show(Aviso $aviso): JsonResponse
    {
        return ApiResponse::success(new AvisoResource($aviso), 'Detalle del aviso');
    }

    public function update(AvisoRequest $request, Aviso $aviso): JsonResponse
    {
        $aviso->update($request->validated());
        Actividad::registrar('avisos', 'editar', "Se actualizó el aviso \"{$aviso->titulo}\"", 'megaphone-outline');

        return ApiResponse::success(new AvisoResource($aviso->fresh()), 'Aviso actualizado correctamente');
    }

    public function destroy(Aviso $aviso): JsonResponse
    {
        $aviso->delete();
        Actividad::registrar('avisos', 'eliminar', "Se eliminó el aviso \"{$aviso->titulo}\"", 'trash-outline');

        return ApiResponse::success(null, 'Aviso eliminado correctamente');
    }
}
