<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class PedidoRequest extends ApiRequest
{
    public function rules(): array
    {
        $r = $this->requerido();

        return [
            'cliente_id' => [$r, 'integer', Rule::exists('clientes', 'id')],
            'fecha' => ['sometimes', 'date'],
            'observaciones' => ['nullable', 'string', 'max:1000'],
            'confirmar' => ['sometimes', 'boolean'],
            'productos' => [$r, 'array', 'min:1', 'max:50'],
            'productos.*.producto_id' => ['required', 'integer', 'distinct',
                Rule::exists('productos', 'id')->whereNull('deleted_at')],
            'productos.*.cantidad' => ['required', 'integer', 'min:1', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return [
            'productos.required' => 'No se puede registrar un pedido sin productos.',
            'productos.min' => 'No se puede registrar un pedido sin productos.',
            'productos.*.producto_id.exists' => 'Uno de los productos seleccionados ya no existe.',
            'productos.*.producto_id.distinct' => 'Un producto está repetido en el pedido; ajusta su cantidad.',
            'productos.*.cantidad.min' => 'Las cantidades deben ser mayores a cero.',
        ];
    }

    public function attributes(): array
    {
        return [
            'cliente_id' => 'cliente',
            'productos.*.producto_id' => 'producto',
            'productos.*.cantidad' => 'cantidad',
        ];
    }
}
