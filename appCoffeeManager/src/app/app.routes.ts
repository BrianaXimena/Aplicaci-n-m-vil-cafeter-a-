import type { Routes } from '@angular/router';

import { authGuard, invitadoGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: 'login', canActivate: [invitadoGuard], loadComponent: () => import('./auth/login.page').then((m) => m.LoginPage) },
  {
    path: '',
    canActivate: [authGuard],
    children: [
      { path: 'inicio', loadComponent: () => import('./home/home.page').then((m) => m.HomePage) },

      { path: 'avisos', loadComponent: () => import('./avisos/avisos.page').then((m) => m.AvisosPage) },
      { path: 'avisos/nuevo', loadComponent: () => import('./avisos/aviso-form.page').then((m) => m.AvisoFormPage) },
      { path: 'avisos/:id/editar', loadComponent: () => import('./avisos/aviso-form.page').then((m) => m.AvisoFormPage) },

      { path: 'clientes', loadComponent: () => import('./clientes/clientes.page').then((m) => m.ClientesPage) },
      { path: 'clientes/nuevo', loadComponent: () => import('./clientes/cliente-form.page').then((m) => m.ClienteFormPage) },
      { path: 'clientes/:id', loadComponent: () => import('./clientes/cliente-detalle.page').then((m) => m.ClienteDetallePage) },
      { path: 'clientes/:id/editar', loadComponent: () => import('./clientes/cliente-form.page').then((m) => m.ClienteFormPage) },

      { path: 'productos', loadComponent: () => import('./productos/productos.page').then((m) => m.ProductosPage) },
      { path: 'productos/nuevo', loadComponent: () => import('./productos/producto-form.page').then((m) => m.ProductoFormPage) },
      { path: 'productos/:id', loadComponent: () => import('./productos/producto-detalle.page').then((m) => m.ProductoDetallePage) },
      { path: 'productos/:id/editar', loadComponent: () => import('./productos/producto-form.page').then((m) => m.ProductoFormPage) },

      { path: 'pedidos', loadComponent: () => import('./pedidos/pedidos.page').then((m) => m.PedidosPage) },
      { path: 'pedidos/nuevo', loadComponent: () => import('./pedidos/pedido-form.page').then((m) => m.PedidoFormPage) },
      { path: 'pedidos/:id', loadComponent: () => import('./pedidos/pedido-detalle.page').then((m) => m.PedidoDetallePage) },
      { path: 'pedidos/:id/editar', loadComponent: () => import('./pedidos/pedido-form.page').then((m) => m.PedidoFormPage) },
      { path: 'pedidos/:id/entrega', loadComponent: () => import('./pedidos/entrega.page').then((m) => m.EntregaPage) },
      { path: 'entregas', loadComponent: () => import('./pedidos/entregas.page').then((m) => m.EntregasPage) },

      { path: '', redirectTo: 'inicio', pathMatch: 'full' },
    ],
  },
  { path: '**', redirectTo: 'inicio' },
];
