import type { OnInit} from '@angular/core';
import { Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import type { FormArray, FormControl, FormGroup} from '@angular/forms';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import {
  IonBackButton, IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonSpinner, IonTextarea, IonTitle,
  IonToolbar, ModalController, NavController,
} from '@ionic/angular';
import { catchError, forkJoin, of, startWith } from 'rxjs';

import type { ApiError, Cliente, Pedido, PedidoPayload, Producto } from '../core/models';
import { ClientesService } from '../core/services/clientes.service';
import { PedidosService } from '../core/services/pedidos.service';
import { ProductosService } from '../core/services/productos.service';
import { UiService } from '../core/services/ui.service';
import { aplicarErroresServidor, errorDe } from '../core/utils/formularios';
import { ProductoImagenComponent } from '../shared/components/producto-imagen.component';
import { MonedaPipe } from '../shared/pipes/moneda.pipe';

import { ClienteSelectorComponent } from './components/cliente-selector.modal';
import { ProductoSelectorComponent } from './components/producto-selector.modal';

interface InfoProducto {
  nombre: string;
  precio: number;
  existencias: number;
  imagen: string | null;
  icono?: string;
  disponible: boolean;
}

type LineaForm = FormGroup<{ producto_id: FormControl<number>; cantidad: FormControl<number> }>;

@Component({
  selector: 'app-pedido-form',
  templateUrl: './pedido-form.page.html',
  styleUrls: ['./pedido-form.page.scss'],
  imports: [
    ReactiveFormsModule, MonedaPipe, ProductoImagenComponent, IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle,
    IonContent, IonFooter, IonButton, IonIcon, IonTextarea, IonSpinner,
  ],
})
export class PedidoFormPage implements OnInit {
  readonly id = input<string>();

  private readonly fb = inject(FormBuilder);
  private readonly pedidos = inject(PedidosService);
  private readonly productos = inject(ProductosService);
  private readonly clientes = inject(ClientesService);
  private readonly modalCtrl = inject(ModalController);
  private readonly ui = inject(UiService);
  private readonly route = inject(ActivatedRoute);
  readonly nav = inject(NavController);

  readonly errorDe = errorDe;
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly cliente = signal<Cliente | null>(null);
  readonly info = signal<Record<number, InfoProducto>>({});
  readonly folio = signal('');

  readonly form = this.fb.group({
    cliente_id: this.fb.control<number | null>(null, Validators.required),
    observaciones: this.fb.control('', Validators.maxLength(1000)),
    productos: this.fb.array<LineaForm>([]),
  });

  get lineasForm(): FormArray<LineaForm> {
    return this.form.controls.productos;
  }

  private readonly valores = toSignal(this.lineasForm.valueChanges.pipe(startWith(this.lineasForm.value)), {
    initialValue: [],
  });

  /** Líneas con precio y subtotal calculados automáticamente. */
  readonly lineas = computed(() =>
    this.valores().map((v) => {
      const info = this.info()[v.producto_id ?? 0];
      const cantidad = Number(v.cantidad) || 0;
      return { producto_id: v.producto_id!, cantidad, info, subtotal: Math.round((info?.precio ?? 0) * cantidad * 100) / 100 };
    }),
  );
  readonly total = computed(() => this.lineas().reduce((s, l) => s + l.subtotal, 0));
  readonly articulos = computed(() => this.lineas().reduce((s, l) => s + l.cantidad, 0));

  get esEdicion(): boolean {
    return !!this.id();
  }

  get destino(): string {
    return this.esEdicion ? `/pedidos/${this.id()}` : '/pedidos';
  }

  ngOnInit(): void {
    if (this.esEdicion) {
      this.cargarPedido(Number(this.id()));
      return;
    }
    const clienteId = Number(this.route.snapshot.queryParamMap.get('cliente'));
    if (clienteId) {
      this.clientes.obtener(clienteId).subscribe({ next: (c) => this.asignarCliente(c), error: () => undefined });
    }
  }

  // ----------------------------------------------------------- Cliente

  async elegirCliente(): Promise<void> {
    const modal = await this.modalCtrl.create({ component: ClienteSelectorComponent });
    await modal.present();
    const { data, role } = await modal.onWillDismiss<Cliente>();
    if (role === 'seleccionado' && data) this.asignarCliente(data);
  }

  private asignarCliente(c: Cliente): void {
    this.cliente.set(c);
    this.form.controls.cliente_id.setValue(c.id);
    this.form.controls.cliente_id.markAsTouched();
  }

  // ----------------------------------------------------------- Productos

  async agregarProductos(): Promise<void> {
    const seleccion: Record<number, number> = {};
    for (const l of this.lineas()) seleccion[l.producto_id] = l.cantidad;

    const modal = await this.modalCtrl.create({
      component: ProductoSelectorComponent,
      componentProps: { seleccion, alAgregar: (p: Producto) => this.agregarProducto(p) },
    });
    await modal.present();
  }

  /** Agrega un producto o incrementa su cantidad. Devuelve false si no hay existencias suficientes. */
  agregarProducto(p: Producto): boolean {
    this.info.update((i) => ({
      ...i,
      [p.id]: { nombre: p.nombre, precio: p.precio, existencias: p.existencias, imagen: p.imagen, icono: p.categoria?.icono, disponible: p.estado === 'activo' },
    }));
    const indice = this.lineasForm.controls.findIndex((c) => c.value.producto_id === p.id);
    if (indice >= 0) {
      const ctrl = this.lineasForm.at(indice).controls.cantidad;
      if (ctrl.value >= p.existencias) {
        this.ui.error({ message: `No hay más existencias de ${p.nombre} (disponible ${p.existencias}).` });
        return false;
      }
      ctrl.setValue(ctrl.value + 1);
      ctrl.setValidators(this.validadoresCantidad(p.existencias));
      ctrl.updateValueAndValidity();
      return true;
    }
    if (p.existencias <= 0) {
      this.ui.error({ message: `${p.nombre} está agotado.` });
      return false;
    }
    this.lineasForm.push(this.crearLinea(p.id, 1, p.existencias));
    return true;
  }

  private crearLinea(productoId: number, cantidad: number, existencias: number): LineaForm {
    return this.fb.nonNullable.group({
      producto_id: [productoId],
      cantidad: [cantidad, this.validadoresCantidad(existencias)],
    });
  }

  private validadoresCantidad(existencias: number) {
    return [Validators.required, Validators.min(1), Validators.max(Math.max(existencias, 0)), Validators.pattern(/^\d+$/)];
  }

  cambiarCantidad(indice: number, delta: number): void {
    const ctrl = this.lineasForm.at(indice).controls.cantidad;
    const linea = this.lineas()[indice];
    const nueva = (Number(ctrl.value) || 0) + delta;
    if (nueva < 1) return;
    if (linea.info && nueva > linea.info.existencias) {
      this.ui.error({ message: `Solo hay ${linea.info.existencias} unidades disponibles de ${linea.info.nombre}.` });
      return;
    }
    ctrl.setValue(nueva);
    ctrl.markAsTouched();
  }

  async quitarLinea(indice: number): Promise<void> {
    this.lineasForm.removeAt(indice);
  }

  errorCantidad(indice: number): string {
    const ctrl = this.lineasForm.at(indice)?.controls.cantidad;
    if (!ctrl || ctrl.valid) return '';
    const info = this.lineas()[indice]?.info;
    if (ctrl.hasError('max')) return `Máximo ${info?.existencias ?? 0} disponibles`;
    if (ctrl.hasError('servidor')) return ctrl.getError('servidor');
    return 'La cantidad debe ser mayor a cero';
  }

  // ----------------------------------------------------------- Guardar

  async guardar(confirmar: boolean): Promise<void> {
    if (!this.cliente()) {
      this.form.controls.cliente_id.markAsTouched();
      this.ui.error({ message: 'Selecciona el cliente del pedido.' });
      return;
    }
    if (this.lineasForm.length === 0) {
      this.ui.error({ message: 'No se puede registrar un pedido sin productos.' });
      return;
    }
    const noDisponibles = this.lineas().filter((l) => !l.info?.disponible);
    if (noDisponibles.length) {
      this.ui.error({ message: 'Quita los productos que ya no están disponibles.' });
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.ui.error({ message: 'Revisa las cantidades de los productos.' });
      return;
    }
    if (confirmar) {
      const ok = await this.ui.confirmar({
        titulo: 'Confirmar pedido',
        mensaje: `Se registrará el pedido por ${this.total().toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })} y se descontarán ${this.articulos()} artículo(s) del inventario.`,
        aceptar: 'Confirmar',
      });
      if (!ok) return;
    }

    const v = this.form.getRawValue();
    const datos: PedidoPayload = {
      cliente_id: v.cliente_id!,
      observaciones: v.observaciones?.trim() || null,
      productos: this.lineas().map((l) => ({ producto_id: l.producto_id, cantidad: l.cantidad })),
      ...(this.esEdicion ? {} : { confirmar }),
    };

    this.guardando.set(true);
    const peticion = this.esEdicion ? this.pedidos.actualizar(Number(this.id()), datos) : this.pedidos.crear(datos);
    peticion.subscribe({
      next: (r) => {
        this.guardando.set(false);
        this.ui.exito(r.message);
        this.nav.navigateRoot(`/pedidos/${r.data.id}`, { animationDirection: 'forward' });
      },
      error: (e: ApiError) => {
        this.guardando.set(false);
        aplicarErroresServidor(this.form, e);
        this.ui.error(e, 'No se pudo guardar el pedido');
      },
    });
  }

  // ----------------------------------------------------------- Edición

  private cargarPedido(id: number): void {
    this.cargando.set(true);
    this.pedidos.obtener(id).subscribe({
      next: (p) => this.prepararEdicion(p),
      error: (e: ApiError) => {
        this.ui.error(e);
        this.nav.navigateBack('/pedidos');
      },
    });
  }

  private prepararEdicion(p: Pedido): void {
    if (!p.acciones.editar) {
      this.ui.error({ message: 'Este pedido ya no puede editarse porque fue confirmado, entregado o cancelado.' });
      this.nav.navigateBack(`/pedidos/${p.id}`);
      return;
    }
    this.folio.set(p.folio);
    if (p.cliente) this.asignarCliente(p.cliente);
    this.form.controls.observaciones.setValue(p.observaciones ?? '');

    const detalles = p.detalles ?? [];
    forkJoin(detalles.map((d) => this.productos.obtener(d.producto_id).pipe(catchError(() => of(null))))).subscribe((prods) => {
      const info: Record<number, InfoProducto> = {};
      detalles.forEach((d, i) => {
        const pr = prods[i];
        info[d.producto_id] = pr
          ? { nombre: pr.nombre, precio: pr.precio, existencias: pr.existencias, imagen: pr.imagen, icono: pr.categoria?.icono, disponible: pr.estado === 'activo' }
          : { nombre: d.nombre_producto, precio: d.precio_unitario, existencias: 0, imagen: null, disponible: false };
      });
      this.info.set(info);
      for (const d of detalles) {
        this.lineasForm.push(this.crearLinea(d.producto_id, d.cantidad, info[d.producto_id].existencias));
      }
      this.lineasForm.markAllAsTouched();
      this.cargando.set(false);
    });
    if (!detalles.length) this.cargando.set(false);
  }
}
