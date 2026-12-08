import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable} from 'rxjs';
import { map } from 'rxjs';

import { environment } from '../../../environments/environment';
import type { ApiResponse, Filtros, OperacionInventario, Paginado, Producto, ProductoPayload } from '../models';
import { aParams } from '../utils/http';

@Injectable({ providedIn: 'root' })
export class ProductosService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/productos`;

  listar(filtros: Filtros = {}): Observable<Paginado<Producto>> {
    return this.http.get<ApiResponse<Paginado<Producto>>>(this.url, { params: aParams(filtros) }).pipe(map((r) => r.data));
  }

  obtener(id: number): Observable<Producto> {
    return this.http.get<ApiResponse<Producto>>(`${this.url}/${id}`).pipe(map((r) => r.data));
  }

  crear(datos: ProductoPayload, imagen?: File | null): Observable<ApiResponse<Producto>> {
    return this.http.post<ApiResponse<Producto>>(this.url, this.aFormData(datos, imagen));
  }

  /** Se envía como POST + _method=PUT para que Laravel procese el archivo (multipart). */
  actualizar(id: number, datos: ProductoPayload, imagen?: File | null, eliminarImagen = false): Observable<ApiResponse<Producto>> {
    const fd = this.aFormData(datos, imagen);
    fd.append('_method', 'PUT');
    if (eliminarImagen) fd.append('eliminar_imagen', '1');
    return this.http.post<ApiResponse<Producto>>(`${this.url}/${id}`, fd);
  }

  actualizarExistencias(id: number, operacion: OperacionInventario, cantidad: number, motivo?: string): Observable<ApiResponse<Producto>> {
    return this.http.patch<ApiResponse<Producto>>(`${this.url}/${id}/existencias`, { operacion, cantidad, motivo });
  }

  eliminar(id: number): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.url}/${id}`);
  }

  private aFormData(datos: ProductoPayload, imagen?: File | null): FormData {
    const fd = new FormData();
    for (const [k, v] of Object.entries(datos)) {
      if (v !== null && v !== undefined) fd.append(k, String(v));
    }
    if (imagen) fd.append('imagen', imagen);
    return fd;
  }
}
