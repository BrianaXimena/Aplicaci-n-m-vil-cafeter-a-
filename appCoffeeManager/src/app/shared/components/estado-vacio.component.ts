import { Component, input } from '@angular/core';
import { IonIcon } from '@ionic/angular';

@Component({
  selector: 'app-estado-vacio',
  imports: [IonIcon],
  template: `
    <div class="vacio">
      <div class="icono"><ion-icon [name]="icono()"></ion-icon></div>
      <h3>{{ titulo() }}</h3>
      @if (mensaje()) { <p>{{ mensaje() }}</p> }
      <ng-content></ng-content>
    </div>
  `,
  styles: `
    .vacio { text-align: center; padding: 48px 24px; color: var(--ion-color-medium); }
    .icono { width: 84px; height: 84px; margin: 0 auto 16px; border-radius: 50%; display: grid; place-items: center;
      background: var(--cm-crema-suave); color: var(--ion-color-secondary); font-size: 2.4rem; }
    h3 { margin: 0 0 6px; color: var(--ion-text-color); font-family: var(--cm-fuente-titulos); font-size: 1.2rem; }
    p { margin: 0 auto 16px; max-width: 320px; font-size: 0.9rem; }
  `,
})
export class EstadoVacioComponent {
  readonly icono = input('cafe-outline');
  readonly titulo = input('Sin resultados');
  readonly mensaje = input<string>();
}
