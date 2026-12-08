import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable} from 'rxjs';
import { map } from 'rxjs';

import { environment } from '../../../environments/environment';
import type { ApiResponse, Cliente, ClientePayload, Filtros, Paginado } from '../models';
import { aParams } from '../utils/http';

@Injectable({ providedIn: 'root' })
export class ClientesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/clientes`;

  listar(filtros: Filtros = {}): Observable<Paginado<Cliente>> {
    return this.http.get<ApiResponse<Paginado<Cliente>>>(this.url, { params: aParams(filtros) }).pipe(map((r) => r.data));
  }

  obtener(id: number): Observable<Cliente> {
    return this.http.get<ApiResponse<Cliente>>(`${this.url}/${id}`).pipe(map((r) => r.data));
  }

  crear(datos: ClientePayload): Observable<ApiResponse<Cliente>> {
    return this.http.post<ApiResponse<Cliente>>(this.url, datos);
  }

  actualizar(id: number, datos: ClientePayload): Observable<ApiResponse<Cliente>> {
    return this.http.put<ApiResponse<Cliente>>(`${this.url}/${id}`, datos);
  }

  eliminar(id: number): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.url}/${id}`);
  }
}
