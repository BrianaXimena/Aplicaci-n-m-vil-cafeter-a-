import type { OnInit} from '@angular/core';
import { Component, inject, input, signal } from '@angular/core';
import type { AbstractControl, ValidationErrors } from '@angular/forms';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NavController,
  IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonInput, IonLabel, IonSegment,
  IonSegmentButton, IonSpinner, IonTextarea, IonTitle, IonToggle, IonToolbar } from '@ionic/angular';

import type { ApiError, AvisoPayload } from '../core/models';
import { AvisosService } from '../core/services/avisos.service';
import { UiService } from '../core/services/ui.service';
import { aplicarErroresServidor, errorDe } from '../core/utils/formularios';

function vigenciaValida(g: AbstractControl): ValidationErrors | null {
  const fecha = g.get('fecha')?.value;
  const hasta = g.get('vigente_hasta');
  if (fecha && hasta?.value && hasta.value < fecha) {
    hasta.setErrors({ ...(hasta.errors ?? {}), fechaInvalida: true });
  } else if (hasta?.hasError('fechaInvalida')) {
    const { fechaInvalida: _quitado, ...resto } = hasta.errors ?? {};
    hasta.setErrors(Object.keys(resto).length ? resto : null);
  }
  return null;
}

@Component({
  selector: 'app-aviso-form',
  templateUrl: './aviso-form.page.html',
  imports: [
    ReactiveFormsModule, IonHeader, IonToolbar, IonButtons, IonBackButton, IonTitle, IonContent, IonInput, IonTextarea,
    IonSegment, IonSegmentButton, IonLabel, IonToggle, IonButton, IonIcon, IonSpinner,
  ],
})
export class AvisoFormPage implements OnInit {
  /** Parámetro :id de la ruta (withComponentInputBinding). */
  readonly id = input<string>();

  private readonly fb = inject(FormBuilder);
  private readonly servicio = inject(AvisosService);
  private readonly ui = inject(UiService);
  readonly nav = inject(NavController);

  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly errorDe = errorDe;

  readonly form = this.fb.group(
    {
      titulo: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
      descripcion: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(2000)]],
      tipo: ['aviso' as 'aviso' | 'promocion', Validators.required],
      fecha: [new Date().toISOString().slice(0, 10), Validators.required],
      vigente_hasta: [null as string | null],
      activo: [true],
    },
    { validators: vigenciaValida },
  );

  get esEdicion(): boolean {
    return !!this.id();
  }

  ngOnInit(): void {
    if (!this.esEdicion) return;
    this.cargando.set(true);
    this.servicio.obtener(Number(this.id())).subscribe({
      next: (a) => {
        this.form.patchValue({ ...a, vigente_hasta: a.vigente_hasta ?? null });
        this.cargando.set(false);
      },
      error: (e: ApiError) => {
        this.ui.error(e);
        this.nav.navigateBack('/avisos');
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
    const datos: AvisoPayload = {
      titulo: v.titulo!.trim(),
      descripcion: v.descripcion!.trim(),
      tipo: v.tipo!,
      fecha: v.fecha!,
      vigente_hasta: v.vigente_hasta || null,
      activo: !!v.activo,
    };
    this.guardando.set(true);
    const peticion = this.esEdicion ? this.servicio.actualizar(Number(this.id()), datos) : this.servicio.crear(datos);
    peticion.subscribe({
      next: (r) => {
        this.guardando.set(false);
        this.ui.exito(r.message);
        this.nav.navigateBack('/avisos');
      },
      error: (e: ApiError) => {
        this.guardando.set(false);
        aplicarErroresServidor(this.form, e);
        this.ui.error(e);
      },
    });
  }
}
