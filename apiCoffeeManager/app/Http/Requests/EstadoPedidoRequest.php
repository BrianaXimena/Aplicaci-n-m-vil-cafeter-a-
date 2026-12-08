<?php

namespace App\Http\Requests;

use App\Models\Pedido;
use Illuminate\Validation\Rule;

class EstadoPedidoRequest extends ApiRequest
{
    public function rules(): array
    {
        return [
            'estado' => ['required', Rule::in(Pedido::ESTADOS)],
            'motivo' => ['nullable', 'string', 'max:255'],
            'recibido_por' => ['nullable', 'string', 'max:120'],
            'observaciones_entrega' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
