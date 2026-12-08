import type { OnInit} from '@angular/core';
import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonInput, IonSpinner, IonTextarea, IonTitle,
  IonToolbar, NavController,
} from '@ionic/angular';

import type { ApiError, ClientePayload } from '../core/models';
import { ClientesService } from '../core/services/clientes.service';
import { UiService } from '../core/services/ui.service';
import { aplicarErroresServidor, errorDe } from '../core/utils/formularios';

@Component({
  selector: 'app-cliente-form',
  templateUrl: './cliente-form.page.html',
  imports: [
    ReactiveFormsModule, IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonContent, IonInput, IonTextarea,
    IonButton, IonIcon, IonSpinner,
  ],
})
export class ClienteFormPage implements OnInit {
  readonly id = input<string>();

  private readonly fb = inject(FormBuilder);
  private readonly servicio = inject(ClientesService);
  private readonly ui = inject(UiService);
  readonly nav = inject(NavController);

  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly errorDe = errorDe;

  readonly form = this.fb.group({
    nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
    telefono: ['', [Validators.required, Validators.pattern(/^[\d\s()+-]{10,20}$/)]],
    email: ['', [Validators.email, Validators.maxLength(120)]],
    direccion: ['', [Validators.maxLength(255)]],
  });

  get esEdicion(): boolean {
    return !!this.id();
  }

  get destino(): string {
    return this.esEdicion ? `/clientes/${this.id()}` : '/clientes';
  }

  ngOnInit(): void {
    if (!this.esEdicion) return;
    this.cargando.set(true);
    this.servicio.obtener(Number(this.id())).subscribe({
      next: (c) => {
        this.form.patchValue({ nombre: c.nombre, telefono: c.telefono, email: c.email ?? '', direccion: c.direccion ?? '' });
        this.cargando.set(false);
      },
      error: (e: ApiError) => {
        this.ui.error(e);
        this.nav.navigateBack('/clientes');
      },
    });
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.ui.error({ message: 'Revisa los campos marcados en rojo.' });
      return;
    }
    const v = this.form.getRawValue();
    const datos: ClientePayload = {
      nombre: v.nombre!.trim(),
      telefono: v.telefono!.replace(/\D/g, ''),
      email: v.email?.trim() || null,
      direccion: v.direccion?.trim() || null,
    };
    this.guardando.set(true);
    const peticion = this.esEdicion ? this.servicio.actualizar(Number(this.id()), datos) : this.servicio.crear(datos);
    peticion.subscribe({
      next: (r) => {
        this.guardando.set(false);
        this.ui.exito(r.message);
        this.nav.navigateBack(this.esEdicion ? this.destino : `/clientes/${r.data.id}`);
      },
      error: (e: ApiError) => {
        this.guardando.set(false);
        aplicarErroresServidor(this.form, e);
        this.ui.error(e);
      },
    });
  }
}
