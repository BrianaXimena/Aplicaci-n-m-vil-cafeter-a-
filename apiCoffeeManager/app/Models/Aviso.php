<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Aviso extends Model
{
    protected $table = 'avisos';

    protected $fillable = ['titulo', 'descripcion', 'tipo', 'fecha', 'vigente_hasta', 'activo'];

    protected function casts(): array
    {
        return [
            'fecha' => 'date',
            'vigente_hasta' => 'date',
            'activo' => 'boolean',
        ];
    }
}
