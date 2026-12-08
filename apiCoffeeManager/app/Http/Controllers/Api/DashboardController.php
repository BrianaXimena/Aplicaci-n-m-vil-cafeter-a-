<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ActividadResource;
use App\Http\Resources\AvisoResource;
use App\Http\Resources\PedidoResource;
use App\Http\Resources\ProductoResource;
use App\Http\Responses\ApiResponse;
use App\Models\Actividad;
use App\Models\Aviso;
use App\Models\Cliente;
use App\Models\Pedido;
use App\Models\Producto;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $porEstado = Pedido::selectRaw('estado, COUNT(*) as total')->groupBy('estado')->pluck('total', 'estado');

        return ApiResponse::success([
            'indicadores' => [
                'total_productos' => Producto::count(),
                'total_clientes' => Cliente::count(),
                'pedidos_pendientes' => (int) ($porEstado[Pedido::PENDIENTE] ?? 0),
                'pedidos_en_proceso' => (int) (($porEstado[Pedido::EN_PREPARACION] ?? 0) + ($porEstado[Pedido::LISTO] ?? 0)),
                'pedidos_completados' => (int) ($porEstado[Pedido::ENTREGADO] ?? 0),
                'pedidos_cancelados' => (int) ($porEstado[Pedido::CANCELADO] ?? 0),
                'productos_bajo_inventario' => Producto::bajoInventario()->count(),
                'productos_agotados' => Producto::agotados()->count(),
                'ventas_hoy' => (float) Pedido::where('estado', Pedido::ENTREGADO)->whereDate('entregado_at', today())->sum('total'),
                'avisos_activos' => Aviso::where('activo', true)->count(),
            ],
            'productos_bajo_inventario' => ProductoResource::collection(
                Producto::with('categoria')->whereColumn('existencias', '<=', 'stock_minimo')
                    ->orderBy('existencias')->limit(6)->get()
            )->resolve(),
            'pedidos_recientes' => PedidoResource::collection(
                Pedido::with('cliente')->withCount('detalles')->latest('fecha')->limit(5)->get()
            )->resolve(),
            'avisos_recientes' => AvisoResource::collection(
                Aviso::where('activo', true)->orderByDesc('fecha')->limit(3)->get()
            )->resolve(),
            'actividades' => ActividadResource::collection(
                Actividad::latest('id')->limit(10)->get()
            )->resolve(),
        ], 'Resumen del dashboard');
    }
}
