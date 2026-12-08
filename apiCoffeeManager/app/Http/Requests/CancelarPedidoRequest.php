<?php

namespace App\Http\Requests;

class CancelarPedidoRequest extends ApiRequest
{
    public function rules(): array
    {
        return ['motivo' => ['nullable', 'string', 'max:255']];
    }
}
