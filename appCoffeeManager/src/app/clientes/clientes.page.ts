import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton, IonButtons, IonContent, IonFab, IonFabButton, IonHeader, IonIcon, IonInfiniteScroll,
  IonInfiniteScrollContent, IonItem, IonItemOption, IonItemOptions, IonItemSliding, IonLabel, IonList, IonMenuButton,
  IonRefresher, IonRefresherContent, IonSearchbar, IonTitle, IonToolbar, IonChip,
} from '@ionic/angular';

import type { ApiError, Cliente } from '../core/models';
import { ClientesService } from '../core/services/clientes.service';
import { UiService } from '../core/services/ui.service';
import { ListaPaginada } from '../core/utils/lista-paginada';
import { EstadoVacioComponent } from '../shared/components/estado-vacio.component';
import { ListaSkeletonComponent } from '../shared/components/lista-skeleton.component';

export function iniciales(nombre: string): string {
  return nombre.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
}

@Component({
  selector: 'app-clientes',
  templateUrl: './clientes.page.html',
  imports: [
    RouterLink, DatePipe, EstadoVacioComponent, ListaSkeletonComponent,
    IonHeader, IonToolbar, IonButtons, IonMenuButton, IonTitle, IonContent, IonSearchbar, IonList, IonItemSliding, IonItem,
    IonLabel, IonItemOptions, IonItemOption, IonIcon, IonRefresher, IonRefresherContent, IonInfiniteScroll,
    IonInfiniteScrollContent, IonFab, IonFabButton, IonButton, IonChip,
  ],
})
export class ClientesPage {
  private readonly servicio = inject(ClientesService);
  private readonly ui = inject(UiService);
  private readonly router = inject(Router);

  readonly iniciales = iniciales;
  readonly buscar = signal('');
  readonly orden = signal<'nombre' | 'recientes'>('nombre');

  readonly lista = new ListaPaginada<Cliente>((page) =>
    this.servicio.listar({ page, buscar: this.buscar(), orden: this.orden() }),
  );

  ionViewWillEnter(): void {
    this.lista.recargar();
  }

  filtrar(texto: string | null | undefined): void {
    this.buscar.set(texto ?? '');
    this.lista.recargar();
  }

  ordenar(orden: 'nombre' | 'recientes'): void {
    this.orden.set(orden);
    this.lista.recargar();
  }

  editar(c: Cliente, sliding?: IonItemSliding): void {
    sliding?.close();
    this.router.navigate(['/clientes', c.id, 'editar']);
  }

  async eliminar(c: Cliente, sliding?: IonItemSliding): Promise<void> {
    sliding?.close();
    const ok = await this.ui.confirmar({
      titulo: 'Eliminar cliente',
      mensaje: `¿Deseas eliminar a ${c.nombre}? Los clientes con pedidos en el historial no pueden eliminarse.`,
      aceptar: 'Eliminar',
      destructivo: true,
    });
    if (!ok) return;
    this.ui.conCarga(this.servicio.eliminar(c.id), 'Eliminando cliente...').subscribe({
      next: (r) => {
        this.lista.quitar(c.id);
        this.ui.exito(r.message);
      },
      error: (e: ApiError) => this.ui.error(e, 'No se pudo eliminar'),
    });
  }
}
