import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable} from 'rxjs';
import { map } from 'rxjs';

import { environment } from '../../../environments/environment';
import type { ApiResponse, Aviso, AvisoPayload, Filtros, Paginado } from '../models';
import { aParams } from '../utils/http';

@Injectable({ providedIn: 'root' })
export class AvisosService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/avisos`;

  listar(filtros: Filtros = {}): Observable<Paginado<Aviso>> {
    return this.http.get<ApiResponse<Paginado<Aviso>>>(this.url, { params: aParams(filtros) }).pipe(map((r) => r.data));
  }

  obtener(id: number): Observable<Aviso> {
    return this.http.get<ApiResponse<Aviso>>(`${this.url}/${id}`).pipe(map((r) => r.data));
  }

  crear(datos: AvisoPayload): Observable<ApiResponse<Aviso>> {
    return this.http.post<ApiResponse<Aviso>>(this.url, datos);
  }

  actualizar(id: number, datos: Partial<AvisoPayload>): Observable<ApiResponse<Aviso>> {
    return this.http.put<ApiResponse<Aviso>>(`${this.url}/${id}`, datos);
  }

  eliminar(id: number): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.url}/${id}`);
  }
}
