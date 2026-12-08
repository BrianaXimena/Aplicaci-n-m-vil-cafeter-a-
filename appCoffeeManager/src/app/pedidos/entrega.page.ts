import type { OnInit} from '@angular/core';
import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  IonBackButton, IonButton, IonButtons, IonCheckbox, IonContent, IonHeader, IonIcon, IonInput, IonSpinner, IonTextarea,
  IonTitle, IonToolbar, NavController,
} from '@ionic/angular';
import { forkJoin } from 'rxjs';

import type { ApiError, DetallesPedidoRespuesta, Pedido } from '../core/models';
import { PedidosService } from '../core/services/pedidos.service';
import { UiService } from '../core/services/ui.service';
import { aplicarErroresServidor, errorDe } from '../core/utils/formularios';
import { EstadoBadgeComponent } from '../shared/components/estado-badge.component';
import { MonedaPipe } from '../shared/pipes/moneda.pipe';

/** Módulo 6: verificación de productos y registro de la entrega del pedido. */
@Component({
  selector: 'app-entrega',
  templateUrl: './entrega.page.html',
  styleUrls: ['./entrega.page.scss'],
  imports: [
    ReactiveFormsModule, MonedaPipe, EstadoBadgeComponent, IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle,
    IonContent, IonInput, IonTextarea, IonCheckbox, IonButton, IonIcon, IonSpinner,
  ],
})
export class EntregaPage implements OnInit {
  readonly id = input.required<string>();

  private readonly fb = inject(FormBuilder);
  private readonly servicio = inject(PedidosService);
  private readonly ui = inject(UiService);
  readonly nav = inject(NavController);

  readonly errorDe = errorDe;
  readonly pedido = signal<Pedido | null>(null);
  readonly detalle = signal<DetallesPedidoRespuesta | null>(null);
  readonly verificados = signal<Set<number>>(new Set());
  readonly guardando = signal(false);

  readonly form = this.fb.group({
    recibido_por: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
    observaciones_entrega: ['', Validators.maxLength(1000)],
  });

  ngOnInit(): void {
    const id = Number(this.id());
    forkJoin({ pedido: this.servicio.obtener(id), detalle: this.servicio.detalles(id) }).subscribe({
      next: ({ pedido, detalle }) => {
        if (!pedido.acciones.entregar) {
          this.ui.error({
            message: pedido.estado === 'cancelado'
              ? 'No se puede entregar un pedido cancelado.'
              : pedido.estado === 'entregado'
                ? 'Este pedido ya fue entregado.'
                : 'El pedido debe confirmarse antes de registrar su entrega.',
          });
          this.nav.navigateBack(`/pedidos/${id}`);
          return;
        }
        this.pedido.set(pedido);
        this.detalle.set(detalle);
        this.form.patchValue({ recibido_por: pedido.cliente?.nombre ?? '' });
      },
      error: (e: ApiError) => {
        this.ui.error(e);
        this.nav.navigateBack('/pedidos');
      },
    });
  }

  alternar(id: number, marcado: boolean): void {
    this.verificados.update((s) => {
      const n = new Set(s);
      if (marcado) n.add(id);
      else n.delete(id);
      return n;
    });
  }

  todosVerificados(): boolean {
    const d = this.detalle();
    return !!d && d.detalles.every((x) => this.verificados().has(x.id));
  }

  async registrar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (!this.todosVerificados()) {
      const ok = await this.ui.confirmar({
        titulo: 'Productos sin verificar',
        mensaje: 'No marcaste todos los productos como verificados. ¿Deseas registrar la entrega de todos modos?',
        aceptar: 'Registrar entrega',
      });
      if (!ok) return;
    }
    const v = this.form.getRawValue();
    this.guardando.set(true);
    this.servicio
      .entregar(Number(this.id()), { recibido_por: v.recibido_por!.trim(), observaciones_entrega: v.observaciones_entrega?.trim() || null })
      .subscribe({
        next: (r) => {
          this.guardando.set(false);
          this.ui.exito(r.message);
          this.nav.navigateBack(`/pedidos/${r.data.id}`);
        },
        error: (e: ApiError) => {
          this.guardando.set(false);
          aplicarErroresServidor(this.form, e);
          this.ui.error(e, 'No se pudo registrar la entrega');
        },
      });
  }
}
