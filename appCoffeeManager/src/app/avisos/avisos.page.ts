import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonButton, IonButtons, IonContent, IonFab, IonFabButton, IonHeader, IonIcon, IonInfiniteScroll,
  IonInfiniteScrollContent, IonMenuButton, IonRefresher, IonRefresherContent, IonSearchbar, IonSegment,
  IonSegmentButton, IonTitle, IonToolbar, IonLabel,
} from '@ionic/angular';

import type { Aviso, ApiError } from '../core/models';
import { AvisosService } from '../core/services/avisos.service';
import { UiService } from '../core/services/ui.service';
import { ListaPaginada } from '../core/utils/lista-paginada';
import { EstadoVacioComponent } from '../shared/components/estado-vacio.component';
import { ListaSkeletonComponent } from '../shared/components/lista-skeleton.component';

@Component({
  selector: 'app-avisos',
  templateUrl: './avisos.page.html',
  styleUrls: ['./avisos.page.scss'],
  imports: [
    RouterLink, DatePipe, EstadoVacioComponent, ListaSkeletonComponent,
    IonHeader, IonToolbar, IonButtons, IonMenuButton, IonTitle, IonContent, IonSearchbar, IonSegment, IonSegmentButton,
    IonLabel, IonRefresher, IonRefresherContent, IonInfiniteScroll, IonInfiniteScrollContent, IonFab, IonFabButton,
    IonIcon, IonButton,
  ],
})
export class AvisosPage {
  private readonly servicio = inject(AvisosService);
  private readonly ui = inject(UiService);

  readonly buscar = signal('');
  readonly tipo = signal<'' | 'aviso' | 'promocion'>('');
  readonly orden = signal<'desc' | 'asc'>('desc');

  readonly lista = new ListaPaginada<Aviso>((page) =>
    this.servicio.listar({ page, buscar: this.buscar(), tipo: this.tipo(), orden: this.orden() }),
  );

  ionViewWillEnter(): void {
    this.lista.recargar();
  }

  filtrar(texto: string | null | undefined): void {
    this.buscar.set(texto ?? '');
    this.lista.recargar();
  }

  cambiarTipo(valor: unknown): void {
    this.tipo.set((valor as '' | 'aviso' | 'promocion') ?? '');
    this.lista.recargar();
  }

  alternarOrden(): void {
    this.orden.update((o) => (o === 'desc' ? 'asc' : 'desc'));
    this.lista.recargar();
  }

  async eliminar(aviso: Aviso): Promise<void> {
    const ok = await this.ui.confirmar({
      titulo: 'Eliminar aviso',
      mensaje: `¿Seguro que deseas eliminar "${aviso.titulo}"? Esta acción no se puede deshacer.`,
      aceptar: 'Eliminar',
      destructivo: true,
    });
    if (!ok) return;
    this.ui.conCarga(this.servicio.eliminar(aviso.id), 'Eliminando...').subscribe({
      next: (r) => {
        this.lista.quitar(aviso.id);
        this.ui.exito(r.message);
      },
      error: (e: ApiError) => this.ui.error(e),
    });
  }
}
