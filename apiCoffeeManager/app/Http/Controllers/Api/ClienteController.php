<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ReglaNegocioException;
use App\Http\Controllers\Controller;
use App\Http\Requests\ClienteRequest;
use App\Http\Resources\ClienteResource;
use App\Http\Responses\ApiResponse;
use App\Models\Actividad;
use App\Models\Cliente;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ClienteController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $clientes = Cliente::query()
            ->withCount('pedidos')
            ->when($request->filled('buscar'), fn ($q) => $q->where(fn ($w) => $w
                ->where('nombre', 'like', "%{$request->buscar}%")
                ->orWhere('telefono', 'like', "%{$request->buscar}%")
                ->orWhere('email', 'like', "%{$request->buscar}%")))
            ->when($request->input('orden') === 'recientes',
                fn ($q) => $q->latest(),
                fn ($q) => $q->orderBy('nombre'))
            ->paginate($this->porPagina($request));

        return ApiResponse::paginated($clientes, ClienteResource::class, 'Listado de clientes');
    }

    public function store(ClienteRequest $request): JsonResponse
    {
        $cliente = Cliente::create($request->validated());
        Actividad::registrar('clientes', 'crear', "Nuevo cliente: {$cliente->nombre}", 'person-add-outline');

        return ApiResponse::created(new ClienteResource($cliente->loadCount('pedidos')), 'Cliente registrado correctamente');
    }

    public function show(Cliente $cliente): JsonResponse
    {
        return ApiResponse::success(new ClienteResource($cliente->loadCount('pedidos')), 'Detalle del cliente');
    }

    public function update(ClienteRequest $request, Cliente $cliente): JsonResponse
    {
        $cliente->update($request->validated());
        Actividad::registrar('clientes', 'editar', "Se actualizó el cliente {$cliente->nombre}", 'person-outline');

        return ApiResponse::success(new ClienteResource($cliente->loadCount('pedidos')), 'Cliente actualizado correctamente');
    }

    public function destroy(Cliente $cliente): JsonResponse
    {
        if ($cliente->pedidos()->exists()) {
            throw new ReglaNegocioException('No se puede eliminar el cliente porque tiene pedidos registrados en el historial.');
        }

        $cliente->delete();
        Actividad::registrar('clientes', 'eliminar', "Se eliminó el cliente {$cliente->nombre}", 'person-remove-outline');

        return ApiResponse::success(null, 'Cliente eliminado correctamente');
    }
}
