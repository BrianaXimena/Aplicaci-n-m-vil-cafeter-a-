import { Injectable, inject } from '@angular/core';
import { AlertController, LoadingController, ToastController } from '@ionic/angular';
import type { Observable} from 'rxjs';
import { defer, finalize, from, switchMap } from 'rxjs';

import type { ApiError } from '../models';

/** Mensajes, confirmaciones e indicadores de carga reutilizables. */
@Injectable({ providedIn: 'root' })
export class UiService {
  private readonly toastCtrl = inject(ToastController);
  private readonly alertCtrl = inject(AlertController);
  private readonly loadingCtrl = inject(LoadingController);

  async exito(mensaje: string): Promise<void> {
    await this.toast(mensaje, 'success', 'checkmark-circle-outline');
  }

  async info(mensaje: string): Promise<void> {
    await this.toast(mensaje, 'dark', 'information-circle-outline');
  }

  /** Muestra un error de la API; los detalles de reglas de negocio se listan en una alerta. */
  async error(err: unknown, titulo = 'No se pudo completar la operación'): Promise<void> {
    const e = err as Partial<ApiError>;
    const mensaje = e?.message ?? 'Ocurrió un error inesperado.';
    const detalles = (e?.data as { productos?: string[] } | null)?.productos;

    if (detalles?.length) {
      const alert = await this.alertCtrl.create({
        header: titulo,
        subHeader: mensaje,
        message: detalles.map((d) => `• ${d}`).join('\n'),
        cssClass: 'alerta-detalles',
        buttons: ['Entendido'],
      });
      await alert.present();
      return;
    }
    await this.toast(mensaje, 'danger', 'alert-circle-outline', 4000);
  }

  async confirmar(opts: { titulo: string; mensaje: string; aceptar?: string; destructivo?: boolean }): Promise<boolean> {
    const alert = await this.alertCtrl.create({
      header: opts.titulo,
      message: opts.mensaje,
      buttons: [
        { text: 'Cancelar', role: 'cancel', cssClass: 'btn-cancelar' },
        { text: opts.aceptar ?? 'Aceptar', role: 'confirm', cssClass: opts.destructivo ? 'btn-peligro' : 'btn-aceptar' },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    return role === 'confirm';
  }

  /** Alerta con un campo de texto; devuelve null si se cancela. */
  async pedirTexto(opts: { titulo: string; mensaje?: string; placeholder?: string; aceptar?: string; destructivo?: boolean }): Promise<string | null> {
    const alert = await this.alertCtrl.create({
      header: opts.titulo,
      message: opts.mensaje,
      inputs: [{ name: 'texto', type: 'textarea', placeholder: opts.placeholder ?? '' }],
      buttons: [
        { text: 'Volver', role: 'cancel', cssClass: 'btn-cancelar' },
        { text: opts.aceptar ?? 'Aceptar', role: 'confirm', cssClass: opts.destructivo ? 'btn-peligro' : 'btn-aceptar' },
      ],
    });
    await alert.present();
    const { role, data } = await alert.onDidDismiss();
    return role === 'confirm' ? ((data?.values?.texto as string) ?? '').trim() : null;
  }

  /** Envuelve un observable mostrando un indicador de carga mientras se ejecuta. */
  conCarga<T>(obs: Observable<T>, mensaje = 'Procesando...'): Observable<T> {
    return defer(() => {
      const loading = this.loadingCtrl.create({ message: mensaje, spinner: 'crescent', cssClass: 'carga-cafe' });
      return from(loading.then((l) => l.present().then(() => l))).pipe(
        switchMap((l) => obs.pipe(finalize(() => l.dismiss()))),
      );
    });
  }

  private async toast(message: string, color: string, icon: string, duration = 2500): Promise<void> {
    const t = await this.toastCtrl.create({ message, color, icon, duration, position: 'top', cssClass: 'toast-cafe', buttons: [{ icon: 'close', role: 'cancel' }] });
    await t.present();
  }
}
