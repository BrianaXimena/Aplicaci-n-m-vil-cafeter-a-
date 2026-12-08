<?php

namespace Database\Seeders;

use App\Models\Aviso;
use Illuminate\Database\Seeder;

class AvisoSeeder extends Seeder
{
    public function run(): void
    {
        $hoy = now();
        $avisos = [
            ['titulo' => '2x1 en capuchinos', 'descripcion' => 'Todos los martes de 4 a 6 pm, lleva dos capuchinos por el precio de uno.', 'tipo' => 'promocion', 'fecha' => $hoy->copy()->subDays(1), 'vigente_hasta' => $hoy->copy()->addWeeks(3)],
            ['titulo' => 'Nuevo cold brew de temporada', 'descripcion' => 'Prueba nuestro cold brew con notas de cacao y naranja, disponible por tiempo limitado.', 'tipo' => 'promocion', 'fecha' => $hoy->copy()->subDays(3), 'vigente_hasta' => $hoy->copy()->addMonth()],
            ['titulo' => 'Horario especial de fin de año', 'descripcion' => 'El 24 y 31 de diciembre cerraremos a las 18:00 h. ¡Felices fiestas!', 'tipo' => 'aviso', 'fecha' => $hoy->copy(), 'vigente_hasta' => null],
            ['titulo' => 'Mantenimiento de la máquina de espresso', 'descripcion' => 'El próximo lunes de 7:00 a 9:00 h solo habrá bebidas de método filtrado.', 'tipo' => 'aviso', 'fecha' => $hoy->copy()->subDays(5), 'vigente_hasta' => $hoy->copy()->addDays(5)],
            ['titulo' => 'Tarjeta de lealtad', 'descripcion' => 'Acumula 9 sellos y tu décima bebida es gratis. Pregunta en caja.', 'tipo' => 'promocion', 'fecha' => $hoy->copy()->subDays(10), 'vigente_hasta' => null],
            ['titulo' => 'Capacitación del personal', 'descripcion' => 'Reunión obligatoria de baristas el sábado a las 8:00 h para nuevos métodos de extracción.', 'tipo' => 'aviso', 'fecha' => $hoy->copy()->subDays(14), 'vigente_hasta' => null, 'activo' => false],
        ];

        foreach ($avisos as $a) {
            Aviso::updateOrCreate(['titulo' => $a['titulo']], $a + ['activo' => true]);
        }
    }
}
