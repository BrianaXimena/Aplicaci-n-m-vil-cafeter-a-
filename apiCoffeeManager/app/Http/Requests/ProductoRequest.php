<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class ProductoRequest extends ApiRequest
{
    public function rules(): array
    {
        $r = $this->requerido();

        return [
            'categoria_id' => [$r, 'integer', 'exists:categorias,id'],
            'nombre' => [$r, 'string', 'min:3', 'max:120',
                Rule::unique('productos', 'nombre')->ignore($this->route('producto')?->id)->withoutTrashed()],
            'descripcion' => ['nullable', 'string', 'max:1000'],
            'precio' => [$r, 'numeric', 'gt:0', 'max:99999.99', 'decimal:0,2'],
            'existencias' => [$r, 'integer', 'min:0', 'max:100000'],
            'stock_minimo' => ['sometimes', 'integer', 'min:0', 'max:10000'],
            'estado' => ['sometimes', 'in:activo,inactivo'],
            'imagen' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'eliminar_imagen' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'nombre.unique' => 'Ya existe un producto con este nombre.',
            'precio.gt' => 'El precio debe ser mayor a cero.',
        ];
    }

    public function attributes(): array
    {
        return [
            'categoria_id' => 'categoría', 'descripcion' => 'descripción',
            'stock_minimo' => 'stock mínimo', 'imagen' => 'imagen',
        ];
    }
}
