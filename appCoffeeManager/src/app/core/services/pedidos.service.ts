import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable} from 'rxjs';
import { map } from 'rxjs';

import { environment } from '../../../environments/environment';
import type {
  ApiResponse, DetallesPedidoRespuesta, EntregaPayload, EstadoPedido, Filtros, Paginado, Pedido, PedidoPayload,
} from '../models';
import { aParams } from '../utils/http';

@Injectable({ providedIn: 'root' })
export class PedidosService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/pedidos`;

  listar(filtros: Filtros = {}): Observable<Paginado<Pedido>> {
    return this.http.get<ApiResponse<Paginado<Pedido>>>(this.url, { params: aParams(filtros) }).pipe(map((r) => r.data));
  }

  obtener(id: number): Observable<Pedido> {
    return this.http.get<ApiResponse<Pedido>>(`${this.url}/${id}`).pipe(map((r) => r.data));
  }

  detalles(id: number): Observable<DetallesPedidoRespuesta> {
    return this.http.get<ApiResponse<DetallesPedidoRespuesta>>(`${this.url}/${id}/detalles`).pipe(map((r) => r.data));
  }

  crear(datos: PedidoPayload): Observable<ApiResponse<Pedido>> {
    return this.http.post<ApiResponse<Pedido>>(this.url, datos);
  }

  actualizar(id: number, datos: PedidoPayload): Observable<ApiResponse<Pedido>> {
    return this.http.put<ApiResponse<Pedido>>(`${this.url}/${id}`, datos);
  }

  eliminar(id: number): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.url}/${id}`);
  }

  confirmar(id: number): Observable<ApiResponse<Pedido>> {
    return this.http.post<ApiResponse<Pedido>>(`${this.url}/${id}/confirmar`, {});
  }

  marcarListo(id: number): Observable<ApiResponse<Pedido>> {
    return this.http.post<ApiResponse<Pedido>>(`${this.url}/${id}/listo`, {});
  }

  entregar(id: number, datos: EntregaPayload): Observable<ApiResponse<Pedido>> {
    return this.http.post<ApiResponse<Pedido>>(`${this.url}/${id}/entregar`, datos);
  }

  cancelar(id: number, motivo?: string | null): Observable<ApiResponse<Pedido>> {
    return this.http.post<ApiResponse<Pedido>>(`${this.url}/${id}/cancelar`, { motivo });
  }

  cambiarEstado(id: number, estado: EstadoPedido): Observable<ApiResponse<Pedido>> {
    return this.http.patch<ApiResponse<Pedido>>(`${this.url}/${id}/estado`, { estado });
  }
}
