<?php

namespace App\Http\Requests;

class EntregaPedidoRequest extends ApiRequest
{
    public function rules(): array
    {
        return [
            'recibido_por' => ['nullable', 'string', 'min:3', 'max:120'],
            'observaciones_entrega' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function attributes(): array
    {
        return ['recibido_por' => 'recibido por', 'observaciones_entrega' => 'observaciones de entrega'];
    }
}
