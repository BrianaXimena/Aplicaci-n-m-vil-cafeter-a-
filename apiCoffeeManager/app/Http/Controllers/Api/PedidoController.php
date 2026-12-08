<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ReglaNegocioException;
use App\Http\Controllers\Controller;
use App\Http\Requests\CancelarPedidoRequest;
use App\Http\Requests\EntregaPedidoRequest;
use App\Http\Requests\EstadoPedidoRequest;
use App\Http\Requests\PedidoRequest;
use App\Http\Resources\DetallePedidoResource;
use App\Http\Resources\PedidoResource;
use App\Http\Responses\ApiResponse;
use App\Models\Actividad;
use App\Models\Pedido;
use App\Services\PedidoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PedidoController extends Controller
{
    public function __construct(private readonly PedidoService $servicio) {}

    public function index(Request $request): JsonResponse
    {
        $buscar = trim((string) $request->input('buscar'));
        $estados = array_filter(explode(',', (string) $request->input('estado')));

        $pedidos = Pedido::query()
            ->with('cliente')
            ->withCount('detalles')
            ->when($estados, fn ($q) => $q->whereIn('estado', $estados))
            ->when($request->filled('cliente_id'), fn ($q) => $q->where('cliente_id', $request->integer('cliente_id')))
            ->when($request->filled('fecha_desde'), fn ($q) => $q->whereDate('fecha', '>=', $request->date('fecha_desde')))
            ->when($request->filled('fecha_hasta'), fn ($q) => $q->whereDate('fecha', '<=', $request->date('fecha_hasta')))
            ->when($buscar !== '', function ($q) use ($buscar) {
                $id = (int) preg_replace('/\D/', '', $buscar);
                $q->where(fn ($w) => $w
                    ->whereHas('cliente', fn ($c) => $c->where('nombre', 'like', "%{$buscar}%"))
                    ->when($id > 0, fn ($x) => $x->orWhere('id', $id)));
            })
            ->orderByDesc('fecha')->orderByDesc('id')
            ->paginate($this->porPagina($request));

        return ApiResponse::paginated($pedidos, PedidoResource::class, 'Listado de pedidos');
    }

    public function store(PedidoRequest $request): JsonResponse
    {
        $pedido = $this->servicio->crear($request->validated(), $request->boolean('confirmar'));

        return ApiResponse::created(
            new PedidoResource($pedido),
            $request->boolean('confirmar') ? 'Pedido registrado y confirmado; inventario actualizado' : 'Pedido registrado correctamente'
        );
    }

    public function show(Pedido $pedido): JsonResponse
    {
        return ApiResponse::success(new PedidoResource($pedido->load(['cliente', 'detalles.producto'])), 'Detalle del pedido');
    }

    public function update(PedidoRequest $request, Pedido $pedido): JsonResponse
    {
        return ApiResponse::success(new PedidoResource($this->servicio->actualizar($pedido, $request->validated())), 'Pedido actualizado correctamente');
    }

    public function destroy(Pedido $pedido): JsonResponse
    {
        if ($pedido->inventario_descontado || ! in_array($pedido->estado, [Pedido::PENDIENTE, Pedido::CANCELADO], true)) {
            throw new ReglaNegocioException('Solo se pueden eliminar pedidos pendientes o cancelados. Cancela el pedido primero.');
        }
        $pedido->delete();
        Actividad::registrar('pedidos', 'eliminar', "Se eliminó el pedido {$pedido->folio}", 'trash-outline');

        return ApiResponse::success(null, 'Pedido eliminado correctamente');
    }

    /** Módulo 6: productos que pertenecen al pedido. */
    public function detalles(Pedido $pedido): JsonResponse
    {
        $pedido->load('detalles.producto');

        return ApiResponse::success([
            'pedido_id' => $pedido->id,
            'folio' => $pedido->folio,
            'estado' => $pedido->estado,
            'detalles' => DetallePedidoResource::collection($pedido->detalles)->resolve(),
            'articulos' => (int) $pedido->detalles->sum('cantidad'),
            'total' => (float) $pedido->total,
        ], 'Detalle de productos del pedido');
    }

    public function confirmar(Pedido $pedido): JsonResponse
    {
        return ApiResponse::success(new PedidoResource($this->servicio->confirmar($pedido)), 'Pedido confirmado; inventario descontado');
    }

    public function listo(Pedido $pedido): JsonResponse
    {
        return ApiResponse::success(new PedidoResource($this->servicio->marcarListo($pedido)), 'Pedido listo para entregar');
    }

    public function entregar(EntregaPedidoRequest $request, Pedido $pedido): JsonResponse
    {
        return ApiResponse::success(new PedidoResource($this->servicio->entregar($pedido, $request->validated())), 'Entrega registrada correctamente');
    }

    public function cancelar(CancelarPedidoRequest $request, Pedido $pedido): JsonResponse
    {
        $inventario = $pedido->inventario_descontado;
        $pedido = $this->servicio->cancelar($pedido, $request->input('motivo'));

        return ApiResponse::success(new PedidoResource($pedido),
            $inventario ? 'Pedido cancelado; existencias devueltas al inventario' : 'Pedido cancelado correctamente');
    }

    public function estado(EstadoPedidoRequest $request, Pedido $pedido): JsonResponse
    {
        $pedido = $this->servicio->cambiarEstado($pedido, $request->estado, $request->validated());

        return ApiResponse::success(new PedidoResource($pedido), 'Estado actualizado a: '.Pedido::ETIQUETAS[$pedido->estado]);
    }
}
