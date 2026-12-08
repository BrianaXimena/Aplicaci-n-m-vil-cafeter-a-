import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  IonButton, IonButtons, IonContent, IonFab, IonFabButton, IonHeader, IonIcon, IonInfiniteScroll,
  IonInfiniteScrollContent, IonLabel, IonMenuButton, IonRefresher, IonRefresherContent, IonSearchbar, IonSegment,
  IonSegmentButton, IonTitle, IonToolbar,
} from '@ionic/angular';

import type { EstadoPedido, Pedido } from '../core/models';
import { PedidosService } from '../core/services/pedidos.service';
import { ListaPaginada } from '../core/utils/lista-paginada';
import { EstadoBadgeComponent } from '../shared/components/estado-badge.component';
import { EstadoVacioComponent } from '../shared/components/estado-vacio.component';
import { ListaSkeletonComponent } from '../shared/components/lista-skeleton.component';
import { ESTADOS_PEDIDO } from '../shared/constantes';
import { MonedaPipe } from '../shared/pipes/moneda.pipe';

@Component({
  selector: 'app-pedidos',
  templateUrl: './pedidos.page.html',
  styleUrls: ['./pedidos.page.scss'],
  imports: [
    RouterLink, DatePipe, MonedaPipe, EstadoBadgeComponent, EstadoVacioComponent, ListaSkeletonComponent,
    IonHeader, IonToolbar, IonButtons, IonMenuButton, IonTitle, IonContent, IonSearchbar, IonSegment, IonSegmentButton,
    IonLabel, IonRefresher, IonRefresherContent, IonInfiniteScroll, IonInfiniteScrollContent, IonFab, IonFabButton,
    IonIcon, IonButton,
  ],
})
export class PedidosPage {
  private readonly servicio = inject(PedidosService);
  private readonly route = inject(ActivatedRoute);

  readonly estados = Object.entries(ESTADOS_PEDIDO).map(([valor, info]) => ({ valor: valor as EstadoPedido, ...info }));
  readonly estado = signal<'' | EstadoPedido>('');
  readonly buscar = signal('');

  readonly lista = new ListaPaginada<Pedido>((page) =>
    this.servicio.listar({ page, estado: this.estado(), buscar: this.buscar() }),
  );

  constructor() {
    this.route.queryParamMap.subscribe((q) => {
      const e = q.get('estado') as EstadoPedido | null;
      if (e) this.estado.set(e);
    });
  }

  ionViewWillEnter(): void {
    this.lista.recargar();
  }

  filtrar(texto: string | null | undefined): void {
    this.buscar.set(texto ?? '');
    this.lista.recargar();
  }

  cambiarEstado(valor: unknown): void {
    this.estado.set((valor as '' | EstadoPedido) ?? '');
    this.lista.recargar();
  }
}
