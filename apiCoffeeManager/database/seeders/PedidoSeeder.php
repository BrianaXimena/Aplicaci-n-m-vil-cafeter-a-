<?php

namespace Database\Seeders;

use App\Models\Cliente;
use App\Models\Pedido;
use App\Models\Producto;
use App\Services\PedidoService;
use Illuminate\Database\Seeder;

class PedidoSeeder extends Seeder
{
    /** Genera pedidos mediante el servicio real para que el inventario quede consistente. */
    public function run(PedidoService $servicio): void
    {
        if (Pedido::exists()) {
            return;
        }

        $clientes = Cliente::pluck('id')->all();
        $p = Producto::pluck('id', 'nombre');
        $plantillas = [
            [['Capuchino', 2], ['Pastel de chocolate', 1]],
            [['Americano', 1], ['Sándwich de pavo', 1]],
            [['Frappé de caramelo', 2], ['Galleta de avena', 3]],
            [['Latte de vainilla', 1], ['Bagel de salmón', 1]],
            [['Té chai latte', 2]],
            [['Espresso', 2], ['Chilaquiles verdes', 2]],
            [['Café de olla', 3], ['Galleta de avena', 2]],
            [['Té verde matcha', 1], ['Pastel de chocolate', 1]],
            [['Latte helado', 2], ['Sándwich de pavo', 1]],
            [['Americano', 2], ['Infusión de manzanilla', 1]],
        ];
        // Estados finales para cada pedido generado.
        $destinos = [
            'entregado', 'entregado', 'entregado', 'entregado', 'entregado', 'entregado',
            'cancelado', 'listo', 'en_preparacion', 'en_preparacion', 'pendiente', 'pendiente',
            'entregado', 'entregado', 'cancelado', 'pendiente', 'listo', 'entregado',
        ];

        foreach ($destinos as $i => $destino) {
            $items = collect($plantillas[$i % count($plantillas)])
                ->map(fn ($it) => ['producto_id' => $p[$it[0]], 'cantidad' => $it[1]])->all();

            $pedido = $servicio->crear([
                'cliente_id' => $clientes[array_rand($clientes)],
                'fecha' => now()->subDays(count($destinos) - $i)->setTime(rand(8, 19), rand(0, 59)),
                'observaciones' => $i % 4 === 0 ? 'Leche deslactosada, por favor.' : null,
                'productos' => $items,
            ], confirmar: $destino !== 'pendiente');

            match ($destino) {
                'listo' => $servicio->marcarListo($pedido),
                'entregado' => $servicio->entregar($servicio->marcarListo($pedido), ['observaciones_entrega' => 'Entregado en mostrador']),
                'cancelado' => $servicio->cancelar($pedido, 'Cliente canceló el pedido'),
                default => null,
            };
        }
    }
}
