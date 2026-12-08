import { DatePipe } from '@angular/common';
import { Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonInfiniteScroll, IonInfiniteScrollContent,
  IonSpinner, IonTitle, IonToolbar, NavController,
} from '@ionic/angular';

import type { ApiError, Cliente, Pedido } from '../core/models';
import { ClientesService } from '../core/services/clientes.service';
import { PedidosService } from '../core/services/pedidos.service';
import { UiService } from '../core/services/ui.service';
import { ListaPaginada } from '../core/utils/lista-paginada';
import { EstadoBadgeComponent } from '../shared/components/estado-badge.component';
import { MonedaPipe } from '../shared/pipes/moneda.pipe';

import { iniciales } from './clientes.page';

@Component({
  selector: 'app-cliente-detalle',
  templateUrl: './cliente-detalle.page.html',
  styleUrls: ['./cliente-detalle.page.scss'],
  imports: [
    RouterLink, DatePipe, MonedaPipe, EstadoBadgeComponent, IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle,
    IonContent, IonButton, IonIcon, IonSpinner, IonInfiniteScroll, IonInfiniteScrollContent,
  ],
})
export class ClienteDetallePage {
  readonly id = input.required<string>();

  private readonly servicio = inject(ClientesService);
  private readonly pedidos = inject(PedidosService);
  private readonly ui = inject(UiService);
  private readonly nav = inject(NavController);

  readonly iniciales = iniciales;
  readonly cliente = signal<Cliente | null>(null);
  readonly lista = new ListaPaginada<Pedido>((page) => this.pedidos.listar({ page, cliente_id: this.id() }));

  ionViewWillEnter(): void {
    this.servicio.obtener(Number(this.id())).subscribe({
      next: (c) => this.cliente.set(c),
      error: (e: ApiError) => {
        this.ui.error(e);
        this.nav.navigateBack('/clientes');
      },
    });
    this.lista.recargar();
  }

  async eliminar(): Promise<void> {
    const c = this.cliente();
    if (!c) return;
    const ok = await this.ui.confirmar({ titulo: 'Eliminar cliente', mensaje: `¿Deseas eliminar a ${c.nombre}?`, aceptar: 'Eliminar', destructivo: true });
    if (!ok) return;
    this.ui.conCarga(this.servicio.eliminar(c.id), 'Eliminando...').subscribe({
      next: (r) => {
        this.ui.exito(r.message);
        this.nav.navigateBack('/clientes');
      },
      error: (e: ApiError) => this.ui.error(e, 'No se pudo eliminar'),
    });
  }
}
