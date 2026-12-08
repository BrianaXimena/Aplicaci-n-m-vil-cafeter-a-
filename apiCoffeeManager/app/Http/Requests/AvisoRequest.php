<?php

namespace App\Http\Requests;

class AvisoRequest extends ApiRequest
{
    public function rules(): array
    {
        $r = $this->requerido();

        return [
            'titulo' => [$r, 'string', 'min:3', 'max:120'],
            'descripcion' => [$r, 'string', 'min:5', 'max:2000'],
            'tipo' => [$r, 'in:aviso,promocion'],
            'fecha' => [$r, 'date'],
            'vigente_hasta' => ['nullable', 'date', 'after_or_equal:fecha'],
            'activo' => ['sometimes', 'boolean'],
        ];
    }

    public function attributes(): array
    {
        return ['titulo' => 'título', 'descripcion' => 'descripción', 'vigente_hasta' => 'vigente hasta'];
    }
}
