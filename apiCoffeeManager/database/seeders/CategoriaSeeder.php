<?php

namespace Database\Seeders;

use App\Models\Categoria;
use Illuminate\Database\Seeder;

class CategoriaSeeder extends Seeder
{
    public function run(): void
    {
        $categorias = [
            ['nombre' => 'Cafés', 'descripcion' => 'Bebidas calientes a base de espresso y métodos de filtrado', 'icono' => 'cafe-outline'],
            ['nombre' => 'Bebidas frías', 'descripcion' => 'Frappés, cold brew y bebidas heladas', 'icono' => 'snow-outline'],
            ['nombre' => 'Tés', 'descripcion' => 'Tés e infusiones calientes y fríos', 'icono' => 'leaf-outline'],
            ['nombre' => 'Postres', 'descripcion' => 'Pasteles, galletas y repostería', 'icono' => 'ice-cream-outline'],
            ['nombre' => 'Alimentos', 'descripcion' => 'Sándwiches, bagels y opciones saladas', 'icono' => 'restaurant-outline'],
        ];

        foreach ($categorias as $c) {
            Categoria::updateOrCreate(['nombre' => $c['nombre']], $c);
        }
    }
}
