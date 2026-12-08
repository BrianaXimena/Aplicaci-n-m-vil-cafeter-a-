import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  IonButton, IonButtons, IonChip, IonContent, IonFab, IonFabButton, IonHeader, IonIcon, IonInfiniteScroll,
  IonInfiniteScrollContent, IonLabel, IonMenuButton, IonRefresher, IonRefresherContent, IonSearchbar, IonSegment,
  IonSegmentButton, IonTitle, IonToolbar,
} from '@ionic/angular';

import type { ApiError, Categoria, NivelInventario, Producto } from '../core/models';
import { CategoriasService } from '../core/services/categorias.service';
import { ProductosService } from '../core/services/productos.service';
import { UiService } from '../core/services/ui.service';
import { ListaPaginada } from '../core/utils/lista-paginada';
import { EstadoVacioComponent } from '../shared/components/estado-vacio.component';
import { ListaSkeletonComponent } from '../shared/components/lista-skeleton.component';
import { NivelBadgeComponent } from '../shared/components/nivel-badge.component';
import { ProductoImagenComponent } from '../shared/components/producto-imagen.component';
import { MonedaPipe } from '../shared/pipes/moneda.pipe';

type FiltroNivel = '' | NivelInventario | 'inactivo';

@Component({
  selector: 'app-productos',
  templateUrl: './productos.page.html',
  styleUrls: ['./productos.page.scss'],
  imports: [
    RouterLink, MonedaPipe, EstadoVacioComponent, ListaSkeletonComponent, NivelBadgeComponent, ProductoImagenComponent,
    IonHeader, IonToolbar, IonButtons, IonMenuButton, IonTitle, IonContent, IonSearchbar, IonChip, IonSegment,
    IonSegmentButton, IonLabel, IonRefresher, IonRefresherContent, IonInfiniteScroll, IonInfiniteScrollContent, IonFab,
    IonFabButton, IonIcon, IonButton,
  ],
})
export class ProductosPage {
  private readonly servicio = inject(ProductosService);
  private readonly categoriasSrv = inject(CategoriasService);
  private readonly ui = inject(UiService);
  private readonly route = inject(ActivatedRoute);

  readonly categorias = signal<Categoria[]>([]);
  readonly buscar = signal('');
  readonly categoriaId = signal<number | null>(null);
  readonly nivel = signal<FiltroNivel>('');

  readonly lista = new ListaPaginada<Producto>((page) => {
    const nivel = this.nivel();
    return this.servicio.listar({
      page,
      buscar: this.buscar(),
      categoria_id: this.categoriaId(),
      nivel: nivel === 'inactivo' ? '' : nivel,
      estado: nivel === 'inactivo' ? 'inactivo' : '',
    });
  });

  constructor() {
    this.categoriasSrv.listar().subscribe({ next: (c) => this.categorias.set(c), error: () => undefined });
    this.route.queryParamMap.subscribe((q) => {
      const n = q.get('nivel') as FiltroNivel | null;
      if (n) this.nivel.set(n);
    });
  }

  ionViewWillEnter(): void {
    this.lista.recargar();
  }

  filtrar(texto: string | null | undefined): void {
    this.buscar.set(texto ?? '');
    this.lista.recargar();
  }

  elegirCategoria(id: number | null): void {
    this.categoriaId.set(this.categoriaId() === id ? null : id);
    this.lista.recargar();
  }

  cambiarNivel(valor: unknown): void {
    this.nivel.set((valor as FiltroNivel) ?? '');
    this.lista.recargar();
  }

  async eliminar(p: Producto, ev: Event): Promise<void> {
    ev.stopPropagation();
    ev.preventDefault();
    const ok = await this.ui.confirmar({
      titulo: 'Eliminar producto',
      mensaje: `¿Eliminar "${p.nombre}"? Si el producto forma parte de pedidos anteriores se dará de baja conservando el historial.`,
      aceptar: 'Eliminar',
      destructivo: true,
    });
    if (!ok) return;
    this.ui.conCarga(this.servicio.eliminar(p.id), 'Eliminando producto...').subscribe({
      next: (r) => {
        this.lista.quitar(p.id);
        this.ui.exito(r.message);
      },
      error: (e: ApiError) => this.ui.error(e),
    });
  }
}
