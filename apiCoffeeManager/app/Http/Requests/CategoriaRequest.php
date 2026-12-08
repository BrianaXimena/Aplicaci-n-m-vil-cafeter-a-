<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class CategoriaRequest extends ApiRequest
{
    public function rules(): array
    {
        $r = $this->requerido();

        return [
            'nombre' => [$r, 'string', 'min:3', 'max:60', Rule::unique('categorias', 'nombre')->ignore($this->route('categoria')?->id)],
            'descripcion' => ['nullable', 'string', 'max:255'],
            'icono' => ['nullable', 'string', 'max:40'],
        ];
    }

    public function attributes(): array
    {
        return ['descripcion' => 'descripción', 'icono' => 'ícono'];
    }
}
