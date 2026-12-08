<?php

namespace App\Http\Resources;

use App\Models\Pedido;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PedidoResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'folio' => $this->folio,
            'cliente_id' => $this->cliente_id,
            'cliente' => new ClienteResource($this->whenLoaded('cliente')),
            'fecha' => $this->fecha?->toIso8601String(),
            'estado' => $this->estado,
            'estado_etiqueta' => Pedido::ETIQUETAS[$this->estado] ?? $this->estado,
            'total' => (float) $this->total,
            'observaciones' => $this->observaciones,
            'inventario_descontado' => $this->inventario_descontado,
            'productos_count' => $this->whenCounted('detalles'),
            'articulos' => $this->whenLoaded('detalles', fn () => (int) $this->detalles->sum('cantidad')),
            'detalles' => DetallePedidoResource::collection($this->whenLoaded('detalles')),
            'confirmado_at' => $this->confirmado_at?->toIso8601String(),
            'entregado_at' => $this->entregado_at?->toIso8601String(),
            'recibido_por' => $this->recibido_por,
            'observaciones_entrega' => $this->observaciones_entrega,
            'cancelado_at' => $this->cancelado_at?->toIso8601String(),
            'motivo_cancelacion' => $this->motivo_cancelacion,
            'acciones' => [
                'editar' => $this->editable,
                'confirmar' => $this->estado === Pedido::PENDIENTE && ! $this->inventario_descontado,
                'marcar_listo' => $this->estado === Pedido::EN_PREPARACION,
                'entregar' => $this->entregable,
                'cancelar' => $this->cancelable,
                'eliminar' => in_array($this->estado, [Pedido::PENDIENTE, Pedido::CANCELADO], true) && ! $this->inventario_descontado,
            ],
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
