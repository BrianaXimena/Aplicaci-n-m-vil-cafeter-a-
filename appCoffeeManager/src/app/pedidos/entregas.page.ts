import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonInfiniteScroll, IonInfiniteScrollContent, IonLabel,
  IonMenuButton, IonRefresher, IonRefresherContent, IonSegment, IonSegmentButton, IonTitle, IonToolbar,
} from '@ionic/angular';

import type { ApiError, Pedido } from '../core/models';
import { PedidosService } from '../core/services/pedidos.service';
import { UiService } from '../core/services/ui.service';
import { ListaPaginada } from '../core/utils/lista-paginada';
import { EstadoBadgeComponent } from '../shared/components/estado-badge.component';
import { EstadoVacioComponent } from '../shared/components/estado-vacio.component';
import { ListaSkeletonComponent } from '../shared/components/lista-skeleton.component';
import { MonedaPipe } from '../shared/pipes/moneda.pipe';
import { TiempoRelativoPipe } from '../shared/pipes/tiempo-relativo.pipe';

type Vista = 'por_entregar' | 'entregados';

/** Bandeja de entregas: pedidos en preparación / listos y entregas registradas. */
@Component({
  selector: 'app-entregas',
  templateUrl: './entregas.page.html',
  styleUrls: ['./entregas.page.scss'],
  imports: [
    RouterLink, DatePipe, MonedaPipe, TiempoRelativoPipe, EstadoBadgeComponent, EstadoVacioComponent, ListaSkeletonComponent,
    IonHeader, IonToolbar, IonButtons, IonMenuButton, IonTitle, IonContent, IonSegment, IonSegmentButton, IonLabel,
    IonRefresher, IonRefresherContent, IonInfiniteScroll, IonInfiniteScrollContent, IonIcon, IonButton,
  ],
})
export class EntregasPage {
  private readonly servicio = inject(PedidosService);
  private readonly ui = inject(UiService);

  readonly vista = signal<Vista>('por_entregar');
  readonly lista = new ListaPaginada<Pedido>((page) =>
    this.servicio.listar({ page, estado: this.vista() === 'por_entregar' ? 'en_preparacion,listo' : 'entregado' }),
  );

  ionViewWillEnter(): void {
    this.lista.recargar();
  }

  cambiarVista(v: unknown): void {
    this.vista.set((v as Vista) ?? 'por_entregar');
    this.lista.recargar();
  }

  marcarListo(p: Pedido): void {
    this.ui.conCarga(this.servicio.marcarListo(p.id), 'Actualizando...').subscribe({
      next: (r) => {
        this.lista.reemplazar({ ...p, ...r.data, productos_count: p.productos_count });
        this.ui.exito(r.message);
      },
      error: (e: ApiError) => this.ui.error(e),
    });
  }
}
