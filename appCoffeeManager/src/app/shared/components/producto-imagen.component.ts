import { Component, input, signal } from '@angular/core';
import { IonIcon } from '@ionic/angular';

/** Imagen del producto o, si no tiene, un marcador con el ícono de su categoría. */
@Component({
  selector: 'app-producto-imagen',
  imports: [IonIcon],
  template: `
    @if (src() && !fallo()) {
      <img [src]="src()" [alt]="alt()" (error)="fallo.set(true)" loading="lazy" />
    } @else {
      <div class="marcador"><ion-icon [name]="icono() || 'cafe-outline'"></ion-icon></div>
    }
  `,
  styles: `
    :host { display: block; width: 100%; height: 100%; border-radius: inherit; overflow: hidden; }
    img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .marcador { width: 100%; height: 100%; display: grid; place-items: center; font-size: 1.6em;
      background: linear-gradient(135deg, var(--cm-crema-suave), var(--cm-beige)); color: var(--ion-color-primary); }
  `,
})
export class ProductoImagenComponent {
  readonly src = input<string | null | undefined>(null);
  readonly icono = input<string | undefined>('cafe-outline');
  readonly alt = input('');
  readonly fallo = signal(false);
}
