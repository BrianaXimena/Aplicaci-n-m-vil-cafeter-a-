<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ReglaNegocioException;
use App\Http\Controllers\Controller;
use App\Http\Requests\ExistenciasRequest;
use App\Http\Requests\ProductoRequest;
use App\Http\Resources\ProductoResource;
use App\Http\Responses\ApiResponse;
use App\Models\Actividad;
use App\Models\Producto;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class ProductoController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $buscar = $request->input('buscar');

        $productos = Producto::query()
            ->with('categoria')
            ->when($buscar, fn ($q) => $q->where(fn ($w) => $w
                ->where('nombre', 'like', "%{$buscar}%")
                ->orWhere('descripcion', 'like', "%{$buscar}%")
                ->orWhereHas('categoria', fn ($c) => $c->where('nombre', 'like', "%{$buscar}%"))))
            ->when($request->filled('categoria_id'), fn ($q) => $q->where('categoria_id', $request->integer('categoria_id')))
            ->when($request->filled('estado'), fn ($q) => $q->where('estado', $request->estado))
            ->when($request->boolean('disponibles'), fn ($q) => $q->disponibles())
            ->when($request->input('nivel') === 'agotado', fn ($q) => $q->agotados())
            ->when($request->input('nivel') === 'bajo', fn ($q) => $q->bajoInventario())
            ->when($request->input('nivel') === 'disponible', fn ($q) => $q->whereColumn('existencias', '>', 'stock_minimo'))
            ->orderBy(...match ($request->input('orden')) {
                'precio' => ['precio', 'asc'],
                'existencias' => ['existencias', 'asc'],
                'recientes' => ['created_at', 'desc'],
                default => ['nombre', 'asc'],
            })
            ->paginate($this->porPagina($request));

        return ApiResponse::paginated($productos, ProductoResource::class, 'Listado de productos');
    }

    public function store(ProductoRequest $request): JsonResponse
    {
        $datos = collect($request->validated())->except(['imagen', 'eliminar_imagen'])->all();
        if ($request->hasFile('imagen')) {
            $datos['imagen'] = $request->file('imagen')->store('productos', 'public');
        }

        $producto = Producto::create($datos);
        Actividad::registrar('productos', 'crear', "Nuevo producto: {$producto->nombre}", 'cube-outline');

        return ApiResponse::created(new ProductoResource($producto->load('categoria')->refresh()), 'Producto registrado correctamente');
    }

    public function show(Producto $producto): JsonResponse
    {
        return ApiResponse::success(new ProductoResource($producto->load('categoria')), 'Detalle del producto');
    }

    public function update(ProductoRequest $request, Producto $producto): JsonResponse
    {
        $datos = collect($request->validated())->except(['imagen', 'eliminar_imagen'])->all();

        if ($request->hasFile('imagen') || $request->boolean('eliminar_imagen')) {
            $this->borrarImagen($producto);
            $datos['imagen'] = $request->hasFile('imagen') ? $request->file('imagen')->store('productos', 'public') : null;
        }

        $producto->update($datos);
        Actividad::registrar('productos', 'editar', "Se actualizó el producto {$producto->nombre}", 'cube-outline');

        return ApiResponse::success(new ProductoResource($producto->load('categoria')), 'Producto actualizado correctamente');
    }

    /** Entrada, salida o ajuste manual de existencias (con bloqueo de fila). */
    public function existencias(ExistenciasRequest $request, Producto $producto): JsonResponse
    {
        $producto = DB::transaction(function () use ($request, $producto) {
            $p = Producto::whereKey($producto->id)->lockForUpdate()->firstOrFail();
            $cantidad = $request->integer('cantidad');

            $nuevo = match ($request->operacion) {
                'entrada' => $p->existencias + $cantidad,
                'salida' => $p->existencias - $cantidad,
                'ajuste' => $cantidad,
            };
            if ($nuevo < 0) {
                throw new ReglaNegocioException("No hay existencias suficientes: disponible {$p->existencias}.", 422);
            }

            $anterior = $p->existencias;
            $p->update(['existencias' => $nuevo]);
            Actividad::registrar('productos', 'inventario',
                "Inventario de {$p->nombre}: {$anterior} → {$nuevo}".($request->motivo ? " ({$request->motivo})" : ''),
                'layers-outline');

            return $p;
        });

        return ApiResponse::success(new ProductoResource($producto->load('categoria')), 'Existencias actualizadas correctamente');
    }

    /**
     * Si el producto aparece en pedidos históricos se aplica eliminación lógica
     * (soft delete + inactivo) para conservar la integridad; si no, se elimina físicamente.
     */
    public function destroy(Producto $producto): JsonResponse
    {
        if ($producto->detalles()->exists()) {
            $producto->update(['estado' => 'inactivo']);
            $producto->delete();
            $mensaje = 'El producto tiene pedidos históricos: se dio de baja conservando el historial';
        } else {
            $this->borrarImagen($producto);
            $producto->forceDelete();
            $mensaje = 'Producto eliminado correctamente';
        }
        Actividad::registrar('productos', 'eliminar', "Se eliminó el producto {$producto->nombre}", 'trash-outline');

        return ApiResponse::success(null, $mensaje);
    }

    private function borrarImagen(Producto $producto): void
    {
        if ($producto->imagen && ! str_starts_with($producto->imagen, 'http')) {
            Storage::disk('public')->delete($producto->imagen);
        }
    }
}
