import { HttpParams } from '@angular/common/http';

import type { Filtros } from '../models';

/** Convierte un objeto de filtros en HttpParams omitiendo valores vacíos. */
export function aParams(filtros: Filtros = {}): HttpParams {
  let params = new HttpParams();
  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor === null || valor === undefined || valor === '') continue;
    params = params.set(clave, typeof valor === 'boolean' ? (valor ? '1' : '0') : String(valor));
  }
  return params;
}
