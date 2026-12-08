<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AvisoResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'titulo' => $this->titulo,
            'descripcion' => $this->descripcion,
            'tipo' => $this->tipo,
            'fecha' => $this->fecha?->toDateString(),
            'vigente_hasta' => $this->vigente_hasta?->toDateString(),
            'activo' => $this->activo,
            'vigente' => $this->activo && (! $this->vigente_hasta || $this->vigente_hasta->endOfDay()->isFuture()),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
