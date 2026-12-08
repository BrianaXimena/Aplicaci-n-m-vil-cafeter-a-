import type { OnInit} from '@angular/core';
import { Component, inject, input, signal } from '@angular/core';
import {
  IonButton, IonButtons, IonChip, IonContent, IonHeader, IonIcon, IonInfiniteScroll, IonInfiniteScrollContent, IonItem,
  IonLabel, IonList, IonSearchbar, IonSpinner, IonThumbnail, IonTitle, IonToolbar, ModalController,
} from '@ionic/angular';

import type { Categoria, Producto } from '../../core/models';
import { CategoriasService } from '../../core/services/categorias.service';
import { ProductosService } from '../../core/services/productos.service';
import { ListaPaginada } from '../../core/utils/lista-paginada';
import { NivelBadgeComponent } from '../../shared/components/nivel-badge.component';
import { ProductoImagenComponent } from '../../shared/components/producto-imagen.component';
import { MonedaPipe } from '../../shared/pipes/moneda.pipe';

/**
 * Modal para agregar productos al pedido. Solo muestra productos activos con existencias,
 * y permite agregar varios sin cerrar el modal.
 */
@Component({
  selector: 'app-producto-selector',
  imports: [
    MonedaPipe, NivelBadgeComponent, ProductoImagenComponent, IonHeader, IonToolbar, IonTitle, IonButtons, IonButton,
    IonIcon, IonContent, IonSearchbar, IonList, IonItem, IonLabel, IonThumbnail, IonSpinner, IonChip, IonInfiniteScroll,
    IonInfiniteScrollContent,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>Agregar productos</ion-title>
        <ion-buttons slot="end"><ion-button (click)="cerrar()" color="secondary" [strong]="true">Listo</ion-button></ion-buttons>
      </ion-toolbar>
      <ion-toolbar>
        <ion-searchbar class="buscador" placeholder="Buscar producto o categoría" [debounce]="350"
          (ionInput)="filtrar($any($event).detail.value)"></ion-searchbar>
        <div class="chips-scroll ion-padding-horizontal">
          <ion-chip [class.activo]="categoriaId() === null" (click)="elegirCategoria(null)">Todas</ion-chip>
          @for (c of categorias(); track c.id) {
            <ion-chip [class.activo]="categoriaId() === c.id" (click)="elegirCategoria(c.id)"><ion-icon [name]="c.icono"></ion-icon>{{ c.nombre }}</ion-chip>
          }
        </div>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding-horizontal">
      @if (lista.cargando()) {
        <div class="ion-text-center ion-padding"><ion-spinner name="crescent" color="secondary"></ion-spinner></div>
      } @else {
        <ion-list lines="none" class="lista-tarjetas ion-padding-top">
          @for (p of lista.items(); track p.id) {
            <ion-item class="item-tarjeta" button [detail]="false" (click)="agregar(p)">
              <ion-thumbnail slot="start"><app-producto-imagen [src]="p.imagen" [icono]="p.categoria?.icono"></app-producto-imagen></ion-thumbnail>
              <ion-label>
                <h3>{{ p.nombre }}</h3>
                <p><span class="precio">{{ p.precio | moneda }}</span> · {{ p.categoria?.nombre }}</p>
                <app-nivel-badge [nivel]="p.nivel_inventario" [texto]="p.existencias + ' disponibles'"></app-nivel-badge>
              </ion-label>
              <div slot="end" class="contador" [class.con-items]="cantidadEn(p.id) > 0">
                @if (cantidadEn(p.id) > 0) { {{ cantidadEn(p.id) }} } @else { <ion-icon name="add"></ion-icon> }
              </div>
            </ion-item>
          } @empty {
            <p class="ion-text-center" style="color: var(--ion-color-medium)">{{ lista.error() || 'No hay productos disponibles con esos filtros.' }}</p>
          }
        </ion-list>
      }
      <ion-infinite-scroll [disabled]="!lista.hayMas()" (ionInfinite)="lista.siguiente($any($event))">
        <ion-infinite-scroll-content></ion-infinite-scroll-content>
      </ion-infinite-scroll>
    </ion-content>
  `,
  styles: `
    .contador { width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; font-weight: 700;
      background: var(--cm-crema-suave); color: var(--ion-color-secondary); font-size: 1.1rem; }
    .contador.con-items { background: var(--ion-color-secondary); color: #fff; font-size: .95rem; }
  `,
})
export class ProductoSelectorComponent implements OnInit {
  /** Cantidades ya agregadas al pedido: { producto_id: cantidad } */
  readonly seleccion = input<Record<number, number>>({});
  /** Callback para agregar un producto sin cerrar el modal. */
  readonly alAgregar = input.required<(p: Producto) => boolean>();

  private readonly modal = inject(ModalController);
  private readonly servicio = inject(ProductosService);
  private readonly categoriasSrv = inject(CategoriasService);

  readonly categorias = signal<Categoria[]>([]);
  readonly buscar = signal('');
  readonly categoriaId = signal<number | null>(null);
  readonly cantidades = signal<Record<number, number>>({});

  readonly lista = new ListaPaginada<Producto>((page) =>
    this.servicio.listar({ page, disponibles: true, buscar: this.buscar(), categoria_id: this.categoriaId() }),
  );

  ngOnInit(): void {
    this.cantidades.set({ ...this.seleccion() });
    this.categoriasSrv.listar().subscribe({ next: (c) => this.categorias.set(c), error: () => undefined });
    this.lista.recargar();
  }

  cantidadEn(id: number): number {
    return this.cantidades()[id] ?? 0;
  }

  filtrar(texto: string | null | undefined): void {
    this.buscar.set(texto ?? '');
    this.lista.recargar();
  }

  elegirCategoria(id: number | null): void {
    this.categoriaId.set(id);
    this.lista.recargar();
  }

  agregar(p: Producto): void {
    if (this.alAgregar()(p)) {
      this.cantidades.update((c) => ({ ...c, [p.id]: (c[p.id] ?? 0) + 1 }));
    }
  }

  cerrar(): void {
    this.modal.dismiss(null, 'cerrar');
  }
}
