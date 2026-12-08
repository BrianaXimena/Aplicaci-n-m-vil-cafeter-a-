<?php

namespace App\Http\Requests;

class ExistenciasRequest extends ApiRequest
{
    public function rules(): array
    {
        return [
            'operacion' => ['required', 'in:entrada,salida,ajuste'],
            'cantidad' => ['required', 'integer', $this->input('operacion') === 'ajuste' ? 'min:0' : 'min:1', 'max:100000'],
            'motivo' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return ['cantidad.min' => 'La cantidad debe ser mayor a cero.'];
    }

    public function attributes(): array
    {
        return ['operacion' => 'operación'];
    }
}
