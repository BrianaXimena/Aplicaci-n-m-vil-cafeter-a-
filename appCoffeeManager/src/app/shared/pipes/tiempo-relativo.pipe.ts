import type { PipeTransform } from '@angular/core';
import { Pipe } from '@angular/core';

const rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });

/** "hace 5 minutos", "ayer", etc. */
@Pipe({ name: 'tiempoRelativo' })
export class TiempoRelativoPipe implements PipeTransform {
  transform(fecha: string | null | undefined): string {
    if (!fecha) return '';
    const seg = Math.round((new Date(fecha).getTime() - Date.now()) / 1000);
    const abs = Math.abs(seg);
    if (abs < 60) return 'justo ahora';
    if (abs < 3600) return rtf.format(Math.round(seg / 60), 'minute');
    if (abs < 86400) return rtf.format(Math.round(seg / 3600), 'hour');
    if (abs < 2592000) return rtf.format(Math.round(seg / 86400), 'day');
    return rtf.format(Math.round(seg / 2592000), 'month');
  }
}
