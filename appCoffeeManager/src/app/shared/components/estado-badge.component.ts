import { Component, computed, input } from '@angular/core';
import { IonIcon } from '@ionic/angular';

import type { EstadoPedido } from '../../core/models';
import { ESTADOS_PEDIDO } from '../constantes';

@Component({
  selector: 'app-estado-badge',
  imports: [IonIcon],
  template: `
    <span class="estado-badge" [class]="'estado-badge estado-' + info().color">
      <ion-icon [name]="info().icono"></ion-icon>{{ info().etiqueta }}
    </span>
  `,
  styles: `
    .estado-badge {
      display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 999px;
      font-size: 0.72rem; font-weight: 600; white-space: nowrap; letter-spacing: 0.02em;
      background: rgba(var(--c), 0.14); color: rgb(var(--c));
    }
    ion-icon { font-size: 0.9rem; }
    .estado-warning { --c: var(--ion-color-warning-rgb); }
    .estado-secondary { --c: var(--ion-color-secondary-rgb); }
    .estado-tertiary { --c: var(--ion-color-tertiary-shade-rgb, var(--ion-color-tertiary-rgb)); }
    .estado-success { --c: var(--ion-color-success-rgb); }
    .estado-danger { --c: var(--ion-color-danger-rgb); }
  `,
})
export class EstadoBadgeComponent {
  readonly estado = input.required<EstadoPedido>();
  readonly info = computed(() => ESTADOS_PEDIDO[this.estado()]);
}
