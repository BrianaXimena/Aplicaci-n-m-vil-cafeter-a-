import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import type { Observable} from 'rxjs';
import { finalize, map, of, tap } from 'rxjs';

import { environment } from '../../../environments/environment';
import type { ApiResponse, Sesion, Usuario } from '../models';

const TOKEN_KEY = 'cm_token';
const USUARIO_KEY = 'cm_usuario';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/auth`;

  private readonly _token = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  private readonly _usuario = signal<Usuario | null>(this.leerUsuario());

  readonly usuario = this._usuario.asReadonly();
  readonly autenticado = computed(() => !!this._token());

  get token(): string | null {
    return this._token();
  }

  login(email: string, password: string): Observable<ApiResponse<Sesion>> {
    return this.http.post<ApiResponse<Sesion>>(`${this.url}/login`, { email, password }).pipe(
      tap((r) => this.guardarSesion(r.data)),
    );
  }

  /** Revalida el token con el servidor y actualiza los datos del usuario. */
  perfil(): Observable<Usuario> {
    return this.http.get<ApiResponse<Usuario>>(`${this.url}/me`).pipe(
      map((r) => r.data),
      tap((u) => {
        this._usuario.set(u);
        localStorage.setItem(USUARIO_KEY, JSON.stringify(u));
      }),
    );
  }

  logout(): Observable<unknown> {
    if (!this._token()) return of(null);
    return this.http.post(`${this.url}/logout`, {}).pipe(finalize(() => this.limpiarSesion()));
  }

  limpiarSesion(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USUARIO_KEY);
    this._token.set(null);
    this._usuario.set(null);
  }

  private guardarSesion(s: Sesion): void {
    localStorage.setItem(TOKEN_KEY, s.token);
    localStorage.setItem(USUARIO_KEY, JSON.stringify(s.usuario));
    this._token.set(s.token);
    this._usuario.set(s.usuario);
  }

  private leerUsuario(): Usuario | null {
    try {
      return JSON.parse(localStorage.getItem(USUARIO_KEY) ?? 'null');
    } catch {
      return null;
    }
  }
}
