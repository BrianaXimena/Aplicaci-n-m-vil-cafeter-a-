<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class ClienteRequest extends ApiRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->has('telefono')) {
            $this->merge(['telefono' => preg_replace('/\D/', '', (string) $this->telefono)]);
        }
        if ($this->has('email')) {
            $this->merge(['email' => $this->email ? mb_strtolower(trim($this->email)) : null]);
        }
    }

    public function rules(): array
    {
        $r = $this->requerido();
        $id = $this->route('cliente')?->id;

        return [
            'nombre' => [$r, 'string', 'min:3', 'max:120'],
            'telefono' => [$r, 'digits_between:10,15', Rule::unique('clientes', 'telefono')->ignore($id)],
            'email' => ['nullable', 'email', 'max:120', Rule::unique('clientes', 'email')->ignore($id)],
            'direccion' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function messages(): array
    {
        return [
            'telefono.unique' => 'Ya existe un cliente registrado con este teléfono.',
            'email.unique' => 'Ya existe un cliente registrado con este correo electrónico.',
        ];
    }

    public function attributes(): array
    {
        return ['nombre' => 'nombre completo', 'telefono' => 'teléfono', 'email' => 'correo electrónico', 'direccion' => 'dirección'];
    }
}
