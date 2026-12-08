<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Pedido extends Model
{
    public const PENDIENTE = 'pendiente';
    public const EN_PREPARACION = 'en_preparacion';
    public const LISTO = 'listo';
    public const ENTREGADO = 'entregado';
    public const CANCELADO = 'cancelado';

    public const ESTADOS = [
        self::PENDIENTE, self::EN_PREPARACION, self::LISTO, self::ENTREGADO, self::CANCELADO,
    ];

    public const ETIQUETAS = [
        self::PENDIENTE => 'Pendiente',
        self::EN_PREPARACION => 'En preparación',
        self::LISTO => 'Listo para entregar',
        self::ENTREGADO => 'Entregado',
        self::CANCELADO => 'Cancelado',
    ];

    protected $table = 'pedidos';

    protected $fillable = [
        'cliente_id', 'fecha', 'estado', 'total', 'observaciones',
        'inventario_descontado', 'confirmado_at', 'entregado_at', 'recibido_por',
        'observaciones_entrega', 'cancelado_at', 'motivo_cancelacion',
    ];

    protected function casts(): array
    {
        return [
            'fecha' => 'datetime',
            'total' => 'decimal:2',
            'inventario_descontado' => 'boolean',
            'confirmado_at' => 'datetime',
            'entregado_at' => 'datetime',
            'cancelado_at' => 'datetime',
        ];
    }

    public function cliente(): BelongsTo
    {
        return $this->belongsTo(Cliente::class);
    }

    public function detalles(): HasMany
    {
        return $this->hasMany(DetallePedido::class);
    }

    public function getFolioAttribute(): string
    {
        return 'PED-'.str_pad((string) $this->id, 5, '0', STR_PAD_LEFT);
    }

    public function getEditableAttribute(): bool
    {
        return $this->estado === self::PENDIENTE && ! $this->inventario_descontado;
    }

    public function getCancelableAttribute(): bool
    {
        return in_array($this->estado, [self::PENDIENTE, self::EN_PREPARACION, self::LISTO], true);
    }

    public function getEntregableAttribute(): bool
    {
        return in_array($this->estado, [self::EN_PREPARACION, self::LISTO], true);
    }
}
