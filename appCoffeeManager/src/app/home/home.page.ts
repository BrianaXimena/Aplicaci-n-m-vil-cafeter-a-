import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { RefresherCustomEvent} from '@ionic/angular';
import {
  IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonMenuButton, IonRefresher, IonRefresherContent,
  IonSkeletonText, IonTitle, IonToolbar
} from '@ionic/angular';

import { environment } from '../../environments/environment';
import type { ApiError, Dashboard } from '../core/models';
import { AuthService } from '../core/services/auth.service';
import { DashboardService } from '../core/services/dashboard.service';
import { ThemeService } from '../core/services/theme.service';
import { EstadoBadgeComponent } from '../shared/components/estado-badge.component';
import { NivelBadgeComponent } from '../shared/components/nivel-badge.component';
import { ProductoImagenComponent } from '../shared/components/producto-imagen.component';
import { MonedaPipe } from '../shared/pipes/moneda.pipe';
import { TiempoRelativoPipe } from '../shared/pipes/tiempo-relativo.pipe';

interface Indicador {
  titulo: string;
  valor: number;
  icono: string;
  color: string;
  enlace: string;
  query?: Partial<Record<'estado' | 'nivel', string>>;
}

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [
    RouterLink, DatePipe, MonedaPipe, TiempoRelativoPipe, EstadoBadgeComponent, NivelBadgeComponent, ProductoImagenComponent,
    IonHeader, IonToolbar, IonButtons, IonMenuButton, IonTitle, IonContent, IonRefresher, IonRefresherContent, IonIcon,
    IonButton, IonSkeletonText,
  ],
})
export class HomePage {
  private readonly servicio = inject(DashboardService);
  readonly auth = inject(AuthService);
  readonly tema = inject(ThemeService);

  readonly nombreCafeteria = environment.nombreCafeteria;
  readonly hoy = new Date();
  readonly datos = signal<Dashboard | null>(null);
  readonly cargando = signal(true);
  readonly error = signal('');

  readonly saludo = computed(() => {
    const h = this.hoy.getHours();
    return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  });

  readonly indicadores = computed<Indicador[]>(() => {
    const i = this.datos()?.indicadores;
    if (!i) return [];
    return [
      { titulo: 'Productos registrados', valor: i.total_productos, icono: 'cafe-outline', color: 'primary', enlace: '/productos' },
      { titulo: 'Clientes', valor: i.total_clientes, icono: 'people-outline', color: 'secondary', enlace: '/clientes' },
      { titulo: 'Pedidos pendientes', valor: i.pedidos_pendientes, icono: 'hourglass-outline', color: 'warning', enlace: '/pedidos', query: { estado: 'pendiente' } },
      { titulo: 'En preparación / listos', valor: i.pedidos_en_proceso, icono: 'flame-outline', color: 'tertiary', enlace: '/entregas' },
      { titulo: 'Pedidos completados', valor: i.pedidos_completados, icono: 'checkmark-done-outline', color: 'success', enlace: '/pedidos', query: { estado: 'entregado' } },
      { titulo: 'Existencias bajas', valor: i.productos_bajo_inventario, icono: 'warning-outline', color: 'warning', enlace: '/productos', query: { nivel: 'bajo' } },
      { titulo: 'Productos agotados', valor: i.productos_agotados, icono: 'ban-outline', color: 'danger', enlace: '/productos', query: { nivel: 'agotado' } },
      { titulo: 'Avisos activos', valor: i.avisos_activos, icono: 'megaphone-outline', color: 'medium', enlace: '/avisos' },
    ];
  });

  readonly accesos = [
    { titulo: 'Nuevo pedido', icono: 'add', enlace: '/pedidos/nuevo', destacado: true },
    { titulo: 'Entregas', icono: 'bag-check-outline', enlace: '/entregas' },
    { titulo: 'Pedidos', icono: 'receipt-outline', enlace: '/pedidos' },
    { titulo: 'Productos', icono: 'cafe-outline', enlace: '/productos' },
    { titulo: 'Clientes', icono: 'people-outline', enlace: '/clientes' },
    { titulo: 'Avisos', icono: 'megaphone-outline', enlace: '/avisos' },
  ];

  ionViewWillEnter(): void {
    this.cargar();
  }

  cargar(evento?: RefresherCustomEvent): void {
    if (!this.datos()) this.cargando.set(true);
    this.error.set('');
    this.servicio.obtener().subscribe({
      next: (d) => {
        this.datos.set(d);
        this.cargando.set(false);
        evento?.target.complete();
      },
      error: (e: ApiError) => {
        this.error.set(e.message);
        this.cargando.set(false);
        evento?.target.complete();
      },
    });
  }
}
