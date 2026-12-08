import type { AbstractControl, FormGroup, ValidationErrors } from '@angular/forms';

import type { ApiError } from '../models';

/** Mensaje de validación del lado del cliente (o del servidor) para un control. */
export function errorDe(control: AbstractControl | null, etiqueta = 'Este campo'): string {
  if (!control || !control.errors) return '';
  const e = control.errors;
  if (e['servidor']) return e['servidor'];
  if (e['required']) return `${etiqueta} es obligatorio.`;
  if (e['email']) return 'Ingresa un correo electrónico válido.';
  if (e['minlength']) return `${etiqueta} debe tener al menos ${e['minlength'].requiredLength} caracteres.`;
  if (e['maxlength']) return `${etiqueta} no debe exceder ${e['maxlength'].requiredLength} caracteres.`;
  if (e['min']) return `${etiqueta} debe ser mayor o igual a ${e['min'].min}.`;
  if (e['max']) return `${etiqueta} debe ser menor o igual a ${e['max'].max}.`;
  if (e['pattern']) return `${etiqueta} tiene un formato no válido.`;
  if (e['mayorACero']) return `${etiqueta} debe ser mayor a cero.`;
  if (e['fechaInvalida']) return 'La fecha de vigencia debe ser posterior a la fecha del aviso.';
  return `${etiqueta} no es válido.`;
}

/** Asigna a cada control los errores 422 devueltos por Laravel. Devuelve true si aplicó alguno. */
export function aplicarErroresServidor(form: FormGroup, err: unknown): boolean {
  const errores = (err as ApiError)?.errores;
  if (!errores) return false;
  let aplicado = false;
  for (const [campo, mensajes] of Object.entries(errores)) {
    const control = form.get(campo);
    if (control) {
      control.setErrors({ ...(control.errors ?? {}), servidor: mensajes[0] });
      control.markAsTouched();
      aplicado = true;
    }
  }
  return aplicado;
}

export function mayorACero(control: AbstractControl): ValidationErrors | null {
  const v = Number(control.value);
  return control.value === null || control.value === '' || v > 0 ? null : { mayorACero: true };
}
