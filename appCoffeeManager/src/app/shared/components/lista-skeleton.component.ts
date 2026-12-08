import { Component, input } from '@angular/core';
import { IonItem, IonLabel, IonList, IonSkeletonText, IonThumbnail } from '@ionic/angular';

@Component({
  selector: 'app-lista-skeleton',
  imports: [IonList, IonItem, IonLabel, IonSkeletonText, IonThumbnail],
  template: `
    <ion-list lines="none" class="lista-tarjetas">
      @for (i of filas(); track i) {
        <ion-item class="item-tarjeta">
          <ion-thumbnail slot="start"><ion-skeleton-text [animated]="true"></ion-skeleton-text></ion-thumbnail>
          <ion-label>
            <h3><ion-skeleton-text [animated]="true" style="width: 60%"></ion-skeleton-text></h3>
            <p><ion-skeleton-text [animated]="true" style="width: 85%"></ion-skeleton-text></p>
            <p><ion-skeleton-text [animated]="true" style="width: 40%"></ion-skeleton-text></p>
          </ion-label>
        </ion-item>
      }
    </ion-list>
  `,
  styles: `ion-thumbnail { --border-radius: 12px; }`,
})
export class ListaSkeletonComponent {
  readonly cantidad = input(6);
  filas = (): number[] => Array.from({ length: this.cantidad() }, (_, i) => i);
}
