<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Log;
use Throwable;

class Actividad extends Model
{
    protected $table = 'actividades';

    protected $fillable = ['modulo', 'accion', 'descripcion', 'icono'];

    /** Registra una actividad sin interrumpir la operación principal si falla. */
    public static function registrar(string $modulo, string $accion, string $descripcion, string $icono = 'information-circle-outline'): void
    {
        try {
            static::create(compact('modulo', 'accion', 'descripcion', 'icono'));
        } catch (Throwable $e) {
            Log::warning('No se pudo registrar la actividad', ['error' => $e->getMessage()]);
        }
    }
}
