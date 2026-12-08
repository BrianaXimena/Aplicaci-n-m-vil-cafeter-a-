import type { OnInit} from '@angular/core';
import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonInput, IonSelect, IonSelectOption,
  IonSpinner, IonTextarea, IonTitle, IonToggle, IonToolbar, NavController,
} from '@ionic/angular';

import type { ApiError, Categoria, ProductoPayload } from '../core/models';
import { CategoriasService } from '../core/services/categorias.service';
import { ProductosService } from '../core/services/productos.service';
import { UiService } from '../core/services/ui.service';
import { aplicarErroresServidor, errorDe, mayorACero } from '../core/utils/formularios';
import { ProductoImagenComponent } from '../shared/components/producto-imagen.component';

const MAX_IMAGEN = 2 * 1024 * 1024;

@Component({
  selector: 'app-producto-form',
  templateUrl: './producto-form.page.html',
  styleUrls: ['./producto-form.page.scss'],
  imports: [
    ReactiveFormsModule, ProductoImagenComponent, IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonContent,
    IonInput, IonTextarea, IonSelect, IonSelectOption, IonToggle, IonButton, IonIcon, IonSpinner,
  ],
})
export class ProductoFormPage implements OnInit {
  readonly id = input<string>();

  private readonly fb = inject(FormBuilder);
  private readonly servicio = inject(ProductosService);
  private readonly categoriasSrv = inject(CategoriasService);
  private readonly ui = inject(UiService);
  readonly nav = inject(NavController);

  readonly categorias = signal<Categoria[]>([]);
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly vistaPrevia = signal<string | null>(null);
  readonly errorDe = errorDe;
  private archivo: File | null = null;
  private eliminarImagen = false;

  readonly form = this.fb.group({
    nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
    descripcion: ['', [Validators.maxLength(1000)]],
    categoria_id: [null as number | null, Validators.required],
    precio: [null as number | null, [Validators.required, mayorACero, Validators.max(99999.99)]],
    existencias: [0 as number | null, [Validators.required, Validators.min(0), Validators.max(100000), Validators.pattern(/^\d+$/)]],
    stock_minimo: [5 as number | null, [Validators.required, Validators.min(0), Validators.max(10000), Validators.pattern(/^\d+$/)]],
    activo: [true],
  });

  get esEdicion(): boolean {
    return !!this.id();
  }

  get destino(): string {
    return this.esEdicion ? `/productos/${this.id()}` : '/productos';
  }

  ngOnInit(): void {
    this.categoriasSrv.listar().subscribe({
      next: (c) => this.categorias.set(c),
      error: (e: ApiError) => this.ui.error(e),
    });
    if (!this.esEdicion) return;
    this.cargando.set(true);
    this.servicio.obtener(Number(this.id())).subscribe({
      next: (p) => {
        this.form.patchValue({
          nombre: p.nombre, descripcion: p.descripcion ?? '', categoria_id: p.categoria_id, precio: p.precio,
          existencias: p.existencias, stock_minimo: p.stock_minimo, activo: p.estado === 'activo',
        });
        this.vistaPrevia.set(p.imagen);
        this.cargando.set(false);
      },
      error: (e: ApiError) => {
        this.ui.error(e);
        this.nav.navigateBack('/productos');
      },
    });
  }

  seleccionarImagen(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      this.ui.error({ message: 'La imagen debe ser JPG, PNG o WEBP.' });
      return;
    }
    if (file.size > MAX_IMAGEN) {
      this.ui.error({ message: 'La imagen no debe pesar más de 2 MB.' });
      return;
    }
    this.archivo = file;
    this.eliminarImagen = false;
    const reader = new FileReader();
    reader.onload = () => this.vistaPrevia.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  quitarImagen(): void {
    this.archivo = null;
    this.eliminarImagen = true;
    this.vistaPrevia.set(null);
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.ui.error({ message: 'Revisa los campos marcados en rojo.' });
      return;
    }
    const v = this.form.getRawValue();
    const datos: ProductoPayload = {
      nombre: v.nombre!.trim(),
      descripcion: v.descripcion?.trim() || null,
      categoria_id: Number(v.categoria_id),
      precio: Number(v.precio),
      existencias: Number(v.existencias),
      stock_minimo: Number(v.stock_minimo),
      estado: v.activo ? 'activo' : 'inactivo',
    };
    this.guardando.set(true);
    const peticion = this.esEdicion
      ? this.servicio.actualizar(Number(this.id()), datos, this.archivo, this.eliminarImagen)
      : this.servicio.crear(datos, this.archivo);
    peticion.subscribe({
      next: (r) => {
        this.guardando.set(false);
        this.ui.exito(r.message);
        this.nav.navigateBack(`/productos/${r.data.id}`);
      },
      error: (e: ApiError) => {
        this.guardando.set(false);
        aplicarErroresServidor(this.form, e);
        this.ui.error(e);
      },
    });
  }
}
