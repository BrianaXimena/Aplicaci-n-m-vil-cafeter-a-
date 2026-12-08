import { computed, signal } from '@angular/core';
import type { InfiniteScrollCustomEvent, RefresherCustomEvent } from '@ionic/angular';
import type { Observable, Subscription } from 'rxjs';

import type { ApiError, Paginacion, Paginado } from '../models';

/**
 * Estado reutilizable para listados paginados de la API.
 * Carga la página 1 y agrega las siguientes con ion-infinite-scroll.
 */
export class ListaPaginada<T extends { id: number }> {
  readonly items = signal<T[]>([]);
  readonly paginacion = signal<Paginacion | null>(null);
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly hayMas = computed(() => {
    const p = this.paginacion();
    return !!p && p.current_page < p.last_page;
  });
  readonly total = computed(() => this.paginacion()?.total ?? 0);

  private sub?: Subscription;

  constructor(private readonly cargarPagina: (pagina: number) => Observable<Paginado<T>>) {}

  /** Recarga desde la página 1. */
  recargar(refresher?: RefresherCustomEvent): void {
    this.sub?.unsubscribe();
    this.cargando.set(this.items().length === 0 || !refresher);
    this.error.set('');
    this.sub = this.cargarPagina(1).subscribe({
      next: (r) => {
        this.items.set(r.items);
        this.paginacion.set(r.pagination);
        this.cargando.set(false);
        refresher?.target.complete();
      },
      error: (e: ApiError) => {
        this.error.set(e.message);
        this.items.set([]);
        this.cargando.set(false);
        refresher?.target.complete();
      },
    });
  }

  /** Carga la siguiente página (ion-infinite-scroll). */
  siguiente(evento: InfiniteScrollCustomEvent): void {
    const p = this.paginacion();
    if (!p || p.current_page >= p.last_page) {
      evento.target.complete();
      return;
    }
    this.cargarPagina(p.current_page + 1).subscribe({
      next: (r) => {
        const ids = new Set(this.items().map((i) => i.id));
        this.items.update((actual) => [...actual, ...r.items.filter((i) => !ids.has(i.id))]);
        this.paginacion.set(r.pagination);
        evento.target.complete();
      },
      error: (e: ApiError) => {
        this.error.set(e.message);
        evento.target.complete();
      },
    });
  }

  quitar(id: number): void {
    this.items.update((l) => l.filter((i) => i.id !== id));
    this.paginacion.update((p) => (p ? { ...p, total: Math.max(0, p.total - 1) } : p));
  }

  reemplazar(item: T): void {
    this.items.update((l) => l.map((i) => (i.id === item.id ? item : i)));
  }
}
