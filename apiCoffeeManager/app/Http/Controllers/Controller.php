<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

abstract class Controller
{
    /** Registros por página: 15 por defecto, máximo 100. */
    protected function porPagina(Request $request): int
    {
        return max(1, min(100, (int) $request->integer('per_page', 15)));
    }
}
