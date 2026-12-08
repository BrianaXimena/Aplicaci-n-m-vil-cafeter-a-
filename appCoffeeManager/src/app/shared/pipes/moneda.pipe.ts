import type { PipeTransform } from '@angular/core';
import { Pipe } from '@angular/core';

const formato = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });

@Pipe({ name: 'moneda' })
export class MonedaPipe implements PipeTransform {
  transform(valor: number | string | null | undefined): string {
    return formato.format(Number(valor ?? 0));
  }
}
