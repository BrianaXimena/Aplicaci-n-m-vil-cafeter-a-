import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import {
  IonApp, IonContent, IonFooter, IonIcon, IonItem, IonLabel, IonList, IonMenu, IonMenuToggle, IonRouterOutlet,
  IonSplitPane, IonToggle,
} from '@ionic/angular';

import { environment } from '../environments/environment';

import { AuthService } from './core/services/auth.service';
import { ThemeService } from './core/services/theme.service';
import { UiService } from './core/services/ui.service';
import { registrarIconos } from './shared/iconos';

interface OpcionMenu {
  titulo: string;
  url: string;
  icono: string;
  descripcion: string;
}

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  imports: [
    IonApp, IonSplitPane, IonMenu, IonContent, IonList, IonMenuToggle, IonItem, IonIcon, IonLabel, IonRouterOutlet,
    IonFooter, IonToggle, RouterLink, RouterLinkActive,
  ],
})
export class AppComponent {
  readonly auth = inject(AuthService);
  readonly tema = inject(ThemeService);
  private readonly ui = inject(UiService);
  private readonly router = inject(Router);

  readonly nombreCafeteria = environment.nombreCafeteria;
  readonly iniciales = computed(() =>
    (this.auth.usuario()?.nombre ?? 'CM').split(' ').slice(0, 2).map((p) => p[0]).join('').toUpperCase(),
  );

  readonly opciones: OpcionMenu[] = [
    { titulo: 'Inicio', url: '/inicio', icono: 'home-outline', descripcion: 'Resumen general' },
    { titulo: 'Pedidos', url: '/pedidos', icono: 'receipt-outline', descripcion: 'Registro y seguimiento' },
    { titulo: 'Entregas', url: '/entregas', icono: 'bag-check-outline', descripcion: 'Pedidos por entregar' },
    { titulo: 'Productos', url: '/productos', icono: 'cafe-outline', descripcion: 'Catálogo e inventario' },
    { titulo: 'Clientes', url: '/clientes', icono: 'people-outline', descripcion: 'Cartera de clientes' },
    { titulo: 'Avisos', url: '/avisos', icono: 'megaphone-outline', descripcion: 'Avisos y promociones' },
  ];

  constructor() {
    registrarIconos();
    this.tema.iniciar();
    if (this.auth.autenticado()) {
      this.auth.perfil().subscribe({ error: () => undefined });
    }
  }

  async cerrarSesion(): Promise<void> {
    const ok = await this.ui.confirmar({ titulo: 'Cerrar sesión', mensaje: '¿Deseas salir de Coffee Manager?', aceptar: 'Salir' });
    if (!ok) return;
    this.auth.logout().subscribe({
      complete: () => this.salir(),
      error: () => this.salir(),
    });
  }

  private salir(): void {
    this.router.navigateByUrl('/login', { replaceUrl: true });
    this.ui.info('Sesión cerrada correctamente');
  }
}
