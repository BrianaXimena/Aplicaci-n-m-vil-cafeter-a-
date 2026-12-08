<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pedidos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cliente_id')->constrained('clientes')->restrictOnDelete()->cascadeOnUpdate();
            $table->dateTime('fecha');
            $table->enum('estado', ['pendiente', 'en_preparacion', 'listo', 'entregado', 'cancelado'])->default('pendiente');
            $table->decimal('total', 12, 2)->default(0);
            $table->text('observaciones')->nullable();
            // Bandera que evita descontar (o devolver) dos veces el inventario.
            $table->boolean('inventario_descontado')->default(false);
            $table->dateTime('confirmado_at')->nullable();
            $table->dateTime('entregado_at')->nullable();
            $table->string('recibido_por', 120)->nullable();
            $table->text('observaciones_entrega')->nullable();
            $table->dateTime('cancelado_at')->nullable();
            $table->string('motivo_cancelacion', 255)->nullable();
            $table->timestamps();

            $table->index(['estado', 'fecha']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pedidos');
    }
};
