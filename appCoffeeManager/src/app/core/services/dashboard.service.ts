import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable} from 'rxjs';
import { map } from 'rxjs';

import { environment } from '../../../environments/environment';
import type { ApiResponse, Dashboard } from '../models';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);

  obtener(): Observable<Dashboard> {
    return this.http.get<ApiResponse<Dashboard>>(`${environment.apiUrl}/dashboard`).pipe(map((r) => r.data));
  }
}
