import { DatePipe } from '@angular/common';
import { Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  AlertController, IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonSpinner, IonTitle,
  IonToolbar, NavController,
} from '@ionic/angular';

import type { ApiError, OperacionInventario, Producto } from '../core/models';
import { ProductosService } from '../core/services/productos.service';
import { UiService } from '../core/services/ui.service';
import { NivelBadgeComponent } from '../shared/components/nivel-badge.component';
import { ProductoImagenComponent } from '../shared/components/producto-imagen.component';
import { MonedaPipe } from '../shared/pipes/moneda.pipe';

const TEXTOS: Record<OperacionInventario, { titulo: string; ayuda: string; boton: string }> = {
  entrada: { titulo: 'Entrada de inventario', ayuda: 'Cantidad que ingresa al almacén.', boton: 'Registrar entrada' },
  salida: { titulo: 'Salida de inventario', ayuda: 'Cantidad que sale por merma o uso interno.', boton: 'Registrar salida' },
  ajuste: { titulo: 'Ajuste de inventario', ayuda: 'Nueva cantidad total en existencia (conteo físico).', boton: 'Aplicar ajuste' },
};

@Component({
  selector: 'app-producto-detalle',
  templateUrl: './producto-detalle.page.html',
  styleUrls: ['./producto-detalle.page.scss'],
  imports: [
    RouterLink, DatePipe, MonedaPipe, NivelBadgeComponent, ProductoImagenComponent, IonHeader, IonToolbar, IonButtons,
    IonBackButton, IonTitle, IonContent, IonButton, IonIcon, IonSpinner,
  ],
})
export class ProductoDetallePage {
  readonly id = input.required<string>();

  private readonly servicio = inject(ProductosService);
  private readonly ui = inject(UiService);
  private readonly nav = inject(NavController);
  private readonly alertCtrl = inject(AlertController);

  readonly producto = signal<Producto | null>(null);

  ionViewWillEnter(): void {
    this.servicio.obtener(Number(this.id())).subscribe({
      next: (p) => this.producto.set(p),
      error: (e: ApiError) => {
        this.ui.error(e);
        this.nav.navigateBack('/productos');
      },
    });
  }

  porcentaje(p: Producto): number {
    const ref = Math.max(p.stock_minimo * 3, p.existencias, 1);
    return Math.min(100, Math.round((p.existencias / ref) * 100));
  }

  async moverInventario(operacion: OperacionInventario): Promise<void> {
    const p = this.producto();
    if (!p) return;
    const t = TEXTOS[operacion];
    const alert = await this.alertCtrl.create({
      header: t.titulo,
      subHeader: `${p.nombre} · existencias actuales: ${p.existencias}`,
      message: t.ayuda,
      inputs: [
        {
          name: 'cantidad', type: 'number', placeholder: 'Cantidad',
          min: operacion === 'ajuste' ? 0 : 1, value: operacion === 'ajuste' ? p.existencias : '',
        },
        { name: 'motivo', type: 'text', placeholder: 'Motivo (opcional)' },
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel', cssClass: 'btn-cancelar' },
        {
          text: t.boton,
          cssClass: 'btn-aceptar',
          handler: (v: { cantidad: string; motivo: string }) => {
            const cantidad = Number(v.cantidad);
            const minimo = operacion === 'ajuste' ? 0 : 1;
            if (v.cantidad === '' || !Number.isInteger(cantidad) || cantidad < minimo) {
              this.ui.error({ message: minimo ? 'La cantidad debe ser un número entero mayor a cero.' : 'La cantidad no puede ser negativa.' });
              return false;
            }
            if (operacion === 'salida' && cantidad > p.existencias) {
              this.ui.error({ message: `No puedes retirar más de ${p.existencias} unidades.` });
              return false;
            }
            this.ui
              .conCarga(this.servicio.actualizarExistencias(p.id, operacion, cantidad, v.motivo?.trim() || undefined), 'Actualizando inventario...')
              .subscribe({
                next: (r) => {
                  this.producto.set(r.data);
                  this.ui.exito(r.message);
                },
                error: (e: ApiError) => this.ui.error(e),
              });
            return true;
          },
        },
      ],
    });
    await alert.present();
  }

  async eliminar(): Promise<void> {
    const p = this.producto();
    if (!p) return;
    const ok = await this.ui.confirmar({
      titulo: 'Eliminar producto',
      mensaje: `¿Eliminar "${p.nombre}"? Si tiene pedidos históricos se dará de baja conservando el historial.`,
      aceptar: 'Eliminar',
      destructivo: true,
    });
    if (!ok) return;
    this.ui.conCarga(this.servicio.eliminar(p.id), 'Eliminando...').subscribe({
      next: (r) => {
        this.ui.exito(r.message);
        this.nav.navigateBack('/productos');
      },
      error: (e: ApiError) => this.ui.error(e),
    });
  }
}
