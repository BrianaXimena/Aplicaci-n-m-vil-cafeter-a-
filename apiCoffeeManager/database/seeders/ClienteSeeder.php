<?php

namespace Database\Seeders;

use App\Models\Cliente;
use Illuminate\Database\Seeder;

class ClienteSeeder extends Seeder
{
    public function run(): void
    {
        $fijos = [
            ['nombre' => 'Público en general', 'telefono' => '0000000000', 'email' => null, 'direccion' => 'Mostrador'],
            ['nombre' => 'María Fernanda López Ruiz', 'telefono' => '5512345678', 'email' => 'maria.lopez@correo.com', 'direccion' => 'Av. Reforma 120, Col. Juárez'],
            ['nombre' => 'Carlos Alberto Méndez Soto', 'telefono' => '5587654321', 'email' => 'carlos.mendez@correo.com', 'direccion' => 'Calle Madero 45, Centro'],
            ['nombre' => 'Ana Sofía Torres Vega', 'telefono' => '5522334455', 'email' => 'ana.torres@correo.com', 'direccion' => 'Insurgentes Sur 890, Del Valle'],
        ];
        foreach ($fijos as $c) {
            Cliente::updateOrCreate(['telefono' => $c['telefono']], $c);
        }

        Cliente::factory()->count(26)->create();
    }
}
