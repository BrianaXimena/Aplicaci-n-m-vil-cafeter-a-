<?php

namespace Database\Seeders;

use App\Models\Categoria;
use App\Models\Producto;
use Illuminate\Database\Seeder;

class ProductoSeeder extends Seeder
{
    public function run(): void
    {
        $cat = Categoria::pluck('id', 'nombre');

        // [categoría, nombre, descripción, precio, existencias, stock mínimo, estado]
        $productos = [
            ['Cafés', 'Espresso', 'Shot doble de espresso de grano veracruzano', 38, 80, 10, 'activo'],
            ['Cafés', 'Americano', 'Espresso con agua caliente, 12 oz', 42, 90, 10, 'activo'],
            ['Cafés', 'Capuchino', 'Espresso, leche vaporizada y espuma cremosa', 55, 60, 10, 'activo'],
            ['Cafés', 'Latte de vainilla', 'Latte con jarabe artesanal de vainilla', 62, 45, 10, 'activo'],
            ['Cafés', 'Mocha', 'Espresso con chocolate semiamargo y leche', 65, 8, 10, 'activo'],
            ['Cafés', 'Café de olla', 'Café tradicional con piloncillo y canela', 45, 35, 8, 'activo'],
            ['Bebidas frías', 'Frappé de caramelo', 'Café helado batido con caramelo y crema batida', 72, 40, 8, 'activo'],
            ['Bebidas frías', 'Cold brew', 'Café extraído en frío por 18 horas', 58, 4, 6, 'activo'],
            ['Bebidas frías', 'Latte helado', 'Espresso con leche fría y hielo', 60, 30, 8, 'activo'],
            ['Bebidas frías', 'Limonada de frutos rojos', 'Limonada natural con frutos del bosque', 48, 0, 5, 'activo'],
            ['Tés', 'Té chai latte', 'Mezcla especiada de té negro con leche', 58, 25, 6, 'activo'],
            ['Tés', 'Té verde matcha', 'Matcha ceremonial con leche vaporizada', 68, 20, 6, 'activo'],
            ['Tés', 'Infusión de manzanilla', 'Manzanilla con miel de abeja', 35, 50, 8, 'activo'],
            ['Postres', 'Pastel de chocolate', 'Rebanada de pastel húmedo de chocolate', 70, 12, 4, 'activo'],
            ['Postres', 'Cheesecake de frutos rojos', 'Rebanada de cheesecake estilo New York', 75, 3, 4, 'activo'],
            ['Postres', 'Galleta de avena', 'Galleta artesanal de avena y pasas', 25, 40, 10, 'activo'],
            ['Postres', 'Croissant de almendra', 'Croissant de mantequilla relleno de crema de almendra', 48, 0, 5, 'activo'],
            ['Alimentos', 'Sándwich de pavo', 'Pan artesanal, pavo, queso panela y aguacate', 89, 18, 5, 'activo'],
            ['Alimentos', 'Bagel de salmón', 'Bagel con queso crema, salmón y alcaparras', 115, 10, 4, 'activo'],
            ['Alimentos', 'Chilaquiles verdes', 'Con pollo, crema y queso fresco', 95, 15, 5, 'activo'],
            ['Alimentos', 'Panini caprese', 'Jitomate, mozzarella fresca y albahaca', 85, 6, 3, 'inactivo'],
        ];

        foreach ($productos as [$categoria, $nombre, $descripcion, $precio, $existencias, $minimo, $estado]) {
            Producto::updateOrCreate(['nombre' => $nombre], [
                'categoria_id' => $cat[$categoria],
                'descripcion' => $descripcion,
                'precio' => $precio,
                'existencias' => $existencias,
                'stock_minimo' => $minimo,
                'estado' => $estado,
            ]);
        }
    }
}
