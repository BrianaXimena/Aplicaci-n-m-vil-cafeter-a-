import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { RefresherCustomEvent} from '@ionic/angular';
import {
  IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonRefresher, IonRefresherContent, IonSpinner,
  IonTitle, IonToolbar, NavController
} from '@ionic/angular';
import type { Observable } from 'rxjs';

import type { ApiError, ApiResponse, Pedido } from '../core/models';
import { PedidosService } from '../core/services/pedidos.service';
import { UiService } from '../core/services/ui.service';
import { EstadoBadgeComponent } from '../shared/components/estado-badge.component';
import { ProductoImagenComponent } from '../shared/components/producto-imagen.component';
import { MonedaPipe } from '../shared/pipes/moneda.pipe';

interface Hito {
  titulo: string;
  fecha: string | null;
  icono: string;
  hecho: boolean;
  cancelado?: boolean;
}

@Component({
  selector: 'app-pedido-detalle',
  templateUrl: './pedido-detalle.page.html',
  styleUrls: ['./pedido-detalle.page.scss'],
  imports: [
    RouterLink, DatePipe, MonedaPipe, EstadoBadgeComponent, ProductoImagenComponent, IonHeader, IonToolbar, IonButtons,
    IonBackButton, IonTitle, IonContent, IonButton, IonIcon, IonSpinner, IonRefresher, IonRefresherContent,
  ],
})
export class PedidoDetallePage {
  readonly id = input.required<string>();

  private readonly servicio = inject(PedidosService);
  private readonly ui = inject(UiService);
  private readonly nav = inject(NavController);

  readonly pedido = signal<Pedido | null>(null);

  readonly hitos = computed<Hito[]>(() => {
    const p = this.pedido();
    if (!p) return [];
    const lista: Hito[] = [
      { titulo: 'Pedido registrado', fecha: p.fecha, icono: 'receipt-outline', hecho: true },
      { titulo: 'Confirmado · en preparación', fecha: p.confirmado_at, icono: 'flame-outline', hecho: !!p.confirmado_at },
      { titulo: 'Listo para entregar', fecha: null, icono: 'notifications-outline', hecho: ['listo', 'entregado'].includes(p.estado) },
      { titulo: 'Entregado', fecha: p.entregado_at, icono: 'checkmark-done-outline', hecho: p.estado === 'entregado' },
    ];
    if (p.estado === 'cancelado') {
      return [
        ...lista.filter((h) => h.hecho),
        { titulo: 'Pedido cancelado', fecha: p.cancelado_at, icono: 'close-circle-outline', hecho: true, cancelado: true },
      ];
    }
    return lista;
  });

  ionViewWillEnter(): void {
    this.cargar();
  }

  cargar(evento?: RefresherCustomEvent): void {
    this.servicio.obtener(Number(this.id())).subscribe({
      next: (p) => {
        this.pedido.set(p);
        evento?.target.complete();
      },
      error: (e: ApiError) => {
        evento?.target.complete();
        this.ui.error(e);
        if (e.status === 404) this.nav.navigateBack('/pedidos');
      },
    });
  }

  async confirmar(): Promise<void> {
    const p = this.pedido()!;
    const ok = await this.ui.confirmar({
      titulo: 'Confirmar pedido',
      mensaje: `Se descontarán del inventario los productos del pedido ${p.folio} y pasará a "En preparación".`,
      aceptar: 'Confirmar',
    });
    if (ok) this.ejecutar(this.servicio.confirmar(p.id), 'Confirmando pedido...');
  }

  async marcarListo(): Promise<void> {
    const p = this.pedido()!;
    const ok = await this.ui.confirmar({ titulo: 'Pedido listo', mensaje: `¿Marcar ${p.folio} como listo para entregar?`, aceptar: 'Marcar listo' });
    if (ok) this.ejecutar(this.servicio.marcarListo(p.id), 'Actualizando estado...');
  }

  async cancelar(): Promise<void> {
    const p = this.pedido()!;
    const motivo = await this.ui.pedirTexto({
      titulo: `Cancelar ${p.folio}`,
      mensaje: p.inventario_descontado
        ? 'Las existencias descontadas se devolverán al inventario. Indica el motivo (opcional):'
        : 'Indica el motivo de la cancelación (opcional):',
      placeholder: 'Motivo de cancelación',
      aceptar: 'Cancelar pedido',
      destructivo: true,
    });
    if (motivo === null) return;
    this.ejecutar(this.servicio.cancelar(p.id, motivo || null), 'Cancelando pedido...');
  }

  async eliminar(): Promise<void> {
    const p = this.pedido()!;
    const ok = await this.ui.confirmar({
      titulo: 'Eliminar pedido',
      mensaje: `¿Eliminar definitivamente el pedido ${p.folio}? Esta acción no se puede deshacer.`,
      aceptar: 'Eliminar',
      destructivo: true,
    });
    if (!ok) return;
    this.ui.conCarga(this.servicio.eliminar(p.id), 'Eliminando...').subscribe({
      next: (r) => {
        this.ui.exito(r.message);
        this.nav.navigateBack('/pedidos');
      },
      error: (e: ApiError) => this.ui.error(e),
    });
  }

  private ejecutar(peticion: Observable<ApiResponse<Pedido>>, mensaje: string): void {
    this.ui.conCarga(peticion, mensaje).subscribe({
      next: (r) => {
        this.pedido.set(r.data);
        this.ui.exito(r.message);
      },
      error: (e: ApiError) => {
        this.ui.error(e, 'No se pudo actualizar el pedido');
        this.cargar();
      },
    });
  }
}
