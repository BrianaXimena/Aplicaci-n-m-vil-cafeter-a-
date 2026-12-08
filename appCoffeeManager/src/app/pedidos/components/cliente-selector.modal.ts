import type { OnInit} from '@angular/core';
import { Component, inject, signal } from '@angular/core';
import {
  IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonInfiniteScroll, IonInfiniteScrollContent, IonItem, IonLabel,
  IonList, IonSearchbar, IonSpinner, IonTitle, IonToolbar, ModalController,
} from '@ionic/angular';

import { iniciales } from '../../clientes/clientes.page';
import type { Cliente } from '../../core/models';
import { ClientesService } from '../../core/services/clientes.service';
import { ListaPaginada } from '../../core/utils/lista-paginada';

/** Modal para elegir el cliente de un pedido (consulta paginada a la API). */
@Component({
  selector: 'app-cliente-selector',
  imports: [
    IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent, IonSearchbar, IonList, IonItem, IonLabel,
    IonSpinner, IonInfiniteScroll, IonInfiniteScrollContent,
  ],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>Seleccionar cliente</ion-title>
        <ion-buttons slot="end"><ion-button (click)="cerrar()"><ion-icon slot="icon-only" name="close"></ion-icon></ion-button></ion-buttons>
      </ion-toolbar>
      <ion-toolbar>
        <ion-searchbar class="buscador" placeholder="Nombre, teléfono o correo" [debounce]="350"
          (ionInput)="filtrar($any($event).detail.value)"></ion-searchbar>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding-horizontal">
      @if (lista.cargando()) {
        <div class="ion-text-center ion-padding"><ion-spinner name="crescent" color="secondary"></ion-spinner></div>
      } @else {
        <ion-list lines="none" class="lista-tarjetas ion-padding-top">
          @for (c of lista.items(); track c.id) {
            <ion-item class="item-tarjeta" button [detail]="false" (click)="elegir(c)">
              <div class="avatar-iniciales" slot="start">{{ iniciales(c.nombre) }}</div>
              <ion-label>
                <h3>{{ c.nombre }}</h3>
                <p>{{ c.telefono }}{{ c.email ? ' · ' + c.email : '' }}</p>
              </ion-label>
              <ion-icon name="chevron-forward" slot="end" color="medium"></ion-icon>
            </ion-item>
          } @empty {
            <p class="ion-text-center" style="color: var(--ion-color-medium)">{{ lista.error() || 'No se encontraron clientes.' }}</p>
          }
        </ion-list>
      }
      <ion-infinite-scroll [disabled]="!lista.hayMas()" (ionInfinite)="lista.siguiente($any($event))">
        <ion-infinite-scroll-content></ion-infinite-scroll-content>
      </ion-infinite-scroll>
    </ion-content>
  `,
})
export class ClienteSelectorComponent implements OnInit {
  private readonly modal = inject(ModalController);
  private readonly servicio = inject(ClientesService);

  readonly iniciales = iniciales;
  readonly buscar = signal('');
  readonly lista = new ListaPaginada<Cliente>((page) => this.servicio.listar({ page, buscar: this.buscar() }));

  ngOnInit(): void {
    this.lista.recargar();
  }

  filtrar(texto: string | null | undefined): void {
    this.buscar.set(texto ?? '');
    this.lista.recargar();
  }

  elegir(c: Cliente): void {
    this.modal.dismiss(c, 'seleccionado');
  }

  cerrar(): void {
    this.modal.dismiss(null, 'cancel');
  }
}
