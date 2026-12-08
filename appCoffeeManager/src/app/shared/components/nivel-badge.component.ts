import { Component, computed, input } from '@angular/core';
import { IonIcon } from '@ionic/angular';

import type { NivelInventario } from '../../core/models';
import { NIVELES_INVENTARIO } from '../constantes';

@Component({
  selector: 'app-nivel-badge',
  imports: [IonIcon],
  template: `<span class="nivel" [class]="'nivel nivel-' + nivel()"><ion-icon [name]="info().icono"></ion-icon>{{ texto() ?? info().etiqueta }}</span>`,
  styles: `
    .nivel { display: inline-flex; align-items: center; gap: 4px; font-size: 0.72rem; font-weight: 600; padding: 3px 9px; border-radius: 999px; }
    .nivel-disponible { background: rgba(var(--ion-color-success-rgb), .13); color: var(--ion-color-success-shade); }
    .nivel-bajo { background: rgba(var(--ion-color-warning-rgb), .18); color: var(--ion-color-warning-shade); }
    .nivel-agotado { background: rgba(var(--ion-color-danger-rgb), .13); color: var(--ion-color-danger); }
  `,
})
export class NivelBadgeComponent {
  readonly nivel = input.required<NivelInventario>();
  readonly texto = input<string>();
  readonly info = computed(() => NIVELES_INVENTARIO[this.nivel()]);
}
