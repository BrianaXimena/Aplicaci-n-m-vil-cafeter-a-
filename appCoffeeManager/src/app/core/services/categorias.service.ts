import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable} from 'rxjs';
import { map, shareReplay } from 'rxjs';

import { environment } from '../../../environments/environment';
import type { ApiResponse, Categoria } from '../models';

@Injectable({ providedIn: 'root' })
export class CategoriasService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/categorias`;
  private cache$?: Observable<Categoria[]>;

  /** Las categorías cambian poco: se guardan en caché durante la sesión. */
  listar(refrescar = false): Observable<Categoria[]> {
    if (!this.cache$ || refrescar) {
      this.cache$ = this.http.get<ApiResponse<Categoria[]>>(this.url).pipe(
        map((r) => r.data),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }
    return this.cache$;
  }
}
