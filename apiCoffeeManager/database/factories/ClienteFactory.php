<?php

namespace Database\Factories;

use App\Models\Cliente;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Cliente> */
class ClienteFactory extends Factory
{
    protected $model = Cliente::class;

    public function definition(): array
    {
        return [
            'nombre' => $this->faker->firstName().' '.$this->faker->lastName().' '.$this->faker->lastName(),
            'telefono' => $this->faker->unique()->numerify('55########'),
            'email' => $this->faker->unique()->safeEmail(),
            'direccion' => $this->faker->streetAddress().', '.$this->faker->city(),
            'created_at' => $this->faker->dateTimeBetween('-6 months', '-1 week'),
        ];
    }
}
