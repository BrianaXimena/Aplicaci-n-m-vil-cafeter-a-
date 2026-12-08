<?php

namespace App\Services;

use App\Exceptions\ReglaNegocioException;
use App\Models\Actividad;
use App\Models\Cliente;
use App\Models\Pedido;
use App\Models\Producto;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/**
 * Lógica de negocio de pedidos e inventario.
 * Toda operación que afecta varios registros se ejecuta dentro de una transacción
 * y bloquea (SELECT ... FOR UPDATE) las filas involucradas para evitar condiciones de carrera.
 */
class PedidoService
{
    /**
     * @param  array{cliente_id:int, fecha?:string, observaciones?:string, productos:array<int,array{producto_id:int,cantidad:int}>}  $datos
     */
    public function crear(array $datos, bool $confirmar = false): Pedido
    {
        return DB::transaction(function () use ($datos, $confirmar) {
            $lineas = $this->prepararLineas($datos['productos']);

            $pedido = Pedido::create([
                'cliente_id' => $datos['cliente_id'],
                'fecha' => $datos['fecha'] ?? now(),
                'estado' => Pedido::PENDIENTE,
                'observaciones' => $datos['observaciones'] ?? null,
                'total' => $lineas->sum('subtotal'),
            ]);
            $pedido->detalles()->createMany($lineas->all());

            $cliente = Cliente::find($datos['cliente_id']);
            Actividad::registrar('pedidos', 'crear', "Nuevo pedido {$pedido->folio} de {$cliente?->nombre} por $".number_format((float) $pedido->total, 2), 'receipt-outline');

            if ($confirmar) {
                $this->confirmarDentroDeTransaccion($pedido);
            }

            return $pedido->fresh(['cliente', 'detalles.producto']);
        });
    }

    public function actualizar(Pedido $pedido, array $datos): Pedido
    {
        return DB::transaction(function () use ($pedido, $datos) {
            $pedido = Pedido::whereKey($pedido->id)->lockForUpdate()->firstOrFail();

            if (! $pedido->editable) {
                throw new ReglaNegocioException('Solo se pueden editar pedidos en estado Pendiente que aún no han sido confirmados.');
            }

            $cambios = collect($datos)->only(['cliente_id', 'fecha', 'observaciones'])->all();

            if (array_key_exists('productos', $datos)) {
                $lineas = $this->prepararLineas($datos['productos']);
                $pedido->detalles()->delete();
                $pedido->detalles()->createMany($lineas->all());
                $cambios['total'] = $lineas->sum('subtotal');
            }

            $pedido->update($cambios);
            Actividad::registrar('pedidos', 'editar', "Se modificó el pedido {$pedido->folio}", 'create-outline');

            return $pedido->fresh(['cliente', 'detalles.producto']);
        });
    }

    /** Confirma el pedido: descuenta inventario y lo pasa a "En preparación". */
    public function confirmar(Pedido $pedido): Pedido
    {
        return DB::transaction(function () use ($pedido) {
            $pedido = Pedido::whereKey($pedido->id)->lockForUpdate()->firstOrFail();
            $this->confirmarDentroDeTransaccion($pedido);

            return $pedido->fresh(['cliente', 'detalles.producto']);
        });
    }

    public function marcarListo(Pedido $pedido): Pedido
    {
        return DB::transaction(function () use ($pedido) {
            $pedido = Pedido::whereKey($pedido->id)->lockForUpdate()->firstOrFail();

            if ($pedido->estado !== Pedido::EN_PREPARACION) {
                throw new ReglaNegocioException('Solo los pedidos en preparación pueden marcarse como listos para entregar.');
            }
            $pedido->update(['estado' => Pedido::LISTO]);
            Actividad::registrar('pedidos', 'listo', "El pedido {$pedido->folio} está listo para entregar", 'notifications-outline');

            return $pedido->fresh(['cliente', 'detalles.producto']);
        });
    }

    public function entregar(Pedido $pedido, array $datos = []): Pedido
    {
        return DB::transaction(function () use ($pedido, $datos) {
            $pedido = Pedido::whereKey($pedido->id)->lockForUpdate()->firstOrFail();

            if ($pedido->estado === Pedido::CANCELADO) {
                throw new ReglaNegocioException('No se puede entregar un pedido cancelado.');
            }
            if ($pedido->estado === Pedido::ENTREGADO) {
                throw new ReglaNegocioException('El pedido ya fue entregado anteriormente.');
            }
            if ($pedido->estado === Pedido::PENDIENTE || ! $pedido->inventario_descontado) {
                throw new ReglaNegocioException('El pedido debe confirmarse antes de registrar su entrega.');
            }

            $pedido->update([
                'estado' => Pedido::ENTREGADO,
                'entregado_at' => now(),
                'recibido_por' => $datos['recibido_por'] ?? $pedido->cliente?->nombre,
                'observaciones_entrega' => $datos['observaciones_entrega'] ?? null,
            ]);
            Actividad::registrar('pedidos', 'entregar', "Se entregó el pedido {$pedido->folio}", 'checkmark-done-outline');
            Log::info('Pedido entregado', ['pedido' => $pedido->id]);

            return $pedido->fresh(['cliente', 'detalles.producto']);
        });
    }

    /** Cancela el pedido y, si ya había descontado inventario, lo devuelve una sola vez. */
    public function cancelar(Pedido $pedido, ?string $motivo = null): Pedido
    {
        return DB::transaction(function () use ($pedido, $motivo) {
            $pedido = Pedido::whereKey($pedido->id)->lockForUpdate()->firstOrFail();

            if ($pedido->estado === Pedido::CANCELADO) {
                throw new ReglaNegocioException('El pedido ya se encuentra cancelado.');
            }
            if ($pedido->estado === Pedido::ENTREGADO) {
                throw new ReglaNegocioException('No se puede cancelar un pedido que ya fue entregado.');
            }

            if ($pedido->inventario_descontado) {
                foreach ($pedido->detalles as $detalle) {
                    Producto::withTrashed()->whereKey($detalle->producto_id)->lockForUpdate()->first()
                        ?->increment('existencias', $detalle->cantidad);
                }
            }

            $pedido->update([
                'estado' => Pedido::CANCELADO,
                'inventario_descontado' => false,
                'cancelado_at' => now(),
                'motivo_cancelacion' => $motivo,
            ]);
            Actividad::registrar('pedidos', 'cancelar', "Se canceló el pedido {$pedido->folio}", 'close-circle-outline');
            Log::info('Pedido cancelado', ['pedido' => $pedido->id, 'motivo' => $motivo]);

            return $pedido->fresh(['cliente', 'detalles.producto']);
        });
    }

    public function cambiarEstado(Pedido $pedido, string $estado, array $datos = []): Pedido
    {
        return match ($estado) {
            Pedido::EN_PREPARACION => $this->confirmar($pedido),
            Pedido::LISTO => $this->marcarListo($pedido),
            Pedido::ENTREGADO => $this->entregar($pedido, $datos),
            Pedido::CANCELADO => $this->cancelar($pedido, $datos['motivo'] ?? null),
            default => throw new ReglaNegocioException('Un pedido no puede regresar al estado Pendiente.', 422),
        };
    }

    // ----------------------------------------------------------------- privados

    private function confirmarDentroDeTransaccion(Pedido $pedido): void
    {
        if ($pedido->inventario_descontado) {
            throw new ReglaNegocioException('El inventario de este pedido ya fue descontado.');
        }
        if ($pedido->estado !== Pedido::PENDIENTE) {
            throw new ReglaNegocioException('Solo se pueden confirmar pedidos en estado Pendiente.');
        }

        $detalles = $pedido->detalles()->get();
        if ($detalles->isEmpty()) {
            throw new ReglaNegocioException('No se puede confirmar un pedido sin productos.', 422);
        }

        $productos = Producto::whereIn('id', $detalles->pluck('producto_id'))
            ->orderBy('id')->lockForUpdate()->get()->keyBy('id');

        $faltantes = [];
        foreach ($detalles as $d) {
            $p = $productos->get($d->producto_id);
            if (! $p || $p->estado !== 'activo') {
                $faltantes[] = "{$d->nombre_producto}: ya no está disponible";
            } elseif ($p->existencias < $d->cantidad) {
                $faltantes[] = "{$p->nombre}: solicitado {$d->cantidad}, disponible {$p->existencias}";
            }
        }
        if ($faltantes) {
            throw new ReglaNegocioException('Existencias insuficientes para confirmar el pedido.', 422, ['productos' => $faltantes]);
        }

        foreach ($detalles as $d) {
            $productos[$d->producto_id]->decrement('existencias', $d->cantidad);
        }

        $pedido->update([
            'estado' => Pedido::EN_PREPARACION,
            'inventario_descontado' => true,
            'confirmado_at' => now(),
        ]);
        Actividad::registrar('pedidos', 'confirmar', "Se confirmó el pedido {$pedido->folio} y se descontó el inventario", 'flame-outline');
    }

    /**
     * Valida existencia, estado y stock de cada producto y calcula precios/subtotales.
     * Los productos repetidos se agrupan sumando sus cantidades.
     *
     * @return Collection<int, array<string, mixed>>
     */
    private function prepararLineas(array $productos): Collection
    {
        if (empty($productos)) {
            throw new ReglaNegocioException('No se puede registrar un pedido sin productos.', 422);
        }

        $agrupados = collect($productos)
            ->groupBy('producto_id')
            ->map(fn ($g, $id) => ['producto_id' => (int) $id, 'cantidad' => (int) $g->sum('cantidad')]);

        $catalogo = Producto::whereIn('id', $agrupados->keys())->get()->keyBy('id');
        $errores = [];

        $lineas = $agrupados->map(function ($item) use ($catalogo, &$errores) {
            $p = $catalogo->get($item['producto_id']);
            if (! $p) {
                $errores[] = "El producto #{$item['producto_id']} ya no existe.";

                return null;
            }
            if ($item['cantidad'] <= 0) {
                $errores[] = "{$p->nombre}: la cantidad debe ser mayor a cero.";

                return null;
            }
            if ($p->estado !== 'activo') {
                $errores[] = "{$p->nombre}: el producto está inactivo.";

                return null;
            }
            if ($p->existencias < $item['cantidad']) {
                $errores[] = "{$p->nombre}: existencias insuficientes (disponible {$p->existencias}).";

                return null;
            }

            return [
                'producto_id' => $p->id,
                'nombre_producto' => $p->nombre,
                'cantidad' => $item['cantidad'],
                'precio_unitario' => $p->precio,
                'subtotal' => round((float) $p->precio * $item['cantidad'], 2),
            ];
        })->filter()->values();

        if ($errores) {
            throw new ReglaNegocioException('Hay productos que no pueden agregarse al pedido.', 422, ['productos' => $errores]);
        }

        return $lineas;
    }
}
