<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Storage;

class Producto extends Model
{
    use SoftDeletes;

    protected $table = 'productos';

    protected $fillable = [
        'categoria_id', 'nombre', 'descripcion', 'precio',
        'existencias', 'stock_minimo', 'imagen', 'estado',
    ];

    protected function casts(): array
    {
        return [
            'precio' => 'decimal:2',
            'existencias' => 'integer',
            'stock_minimo' => 'integer',
        ];
    }

    public function categoria(): BelongsTo
    {
        return $this->belongsTo(Categoria::class);
    }

    public function detalles(): HasMany
    {
        return $this->hasMany(DetallePedido::class);
    }

    /** disponible | bajo | agotado */
    public function getNivelInventarioAttribute(): string
    {
        if ($this->existencias <= 0) {
            return 'agotado';
        }

        return $this->existencias <= $this->stock_minimo ? 'bajo' : 'disponible';
    }

    public function getImagenUrlAttribute(): ?string
    {
        if (! $this->imagen) {
            return null;
        }
        if (str_starts_with($this->imagen, 'http')) {
            return $this->imagen;
        }

        return Storage::disk('public')->url($this->imagen);
    }

    public function scopeActivos(Builder $q): Builder
    {
        return $q->where('estado', 'activo');
    }

    public function scopeDisponibles(Builder $q): Builder
    {
        return $q->where('estado', 'activo')->where('existencias', '>', 0);
    }

    public function scopeAgotados(Builder $q): Builder
    {
        return $q->where('existencias', '<=', 0);
    }

    public function scopeBajoInventario(Builder $q): Builder
    {
        return $q->where('existencias', '>', 0)->whereColumn('existencias', '<=', 'stock_minimo');
    }
}
