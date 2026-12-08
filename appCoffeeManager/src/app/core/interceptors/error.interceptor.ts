import type { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import type { ApiError } from '../models';
import { AuthService } from '../services/auth.service';

/**
 * Manejo centralizado de errores HTTP: convierte cualquier error en un ApiError
 * con mensaje en español y cierra la sesión si el token expiró (401).
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const body = err.error && typeof err.error === 'object' ? err.error : null;
      const apiError: ApiError = {
        status: err.status,
        message: body?.message ?? mensajePorEstado(err.status),
        errores: err.status === 422 && body?.data && !Array.isArray(body.data) && !body.data.productos ? body.data : null,
        data: body?.data ?? null,
      };

      if (err.status === 401 && !req.url.endsWith('/auth/login')) {
        auth.limpiarSesion();
        apiError.message = 'Tu sesión ha expirado. Inicia sesión nuevamente.';
        router.navigateByUrl('/login', { replaceUrl: true });
      }
      if (!err.status || err.status >= 500) {
        console.error('[API]', req.method, req.url, err);
      }

      return throwError(() => apiError);
    }),
  );
};

function mensajePorEstado(status: number): string {
  switch (status) {
    case 0: return 'No se pudo conectar con el servidor. Verifica que la API esté en ejecución.';
    case 401: return 'No autenticado.';
    case 403: return 'No tienes permiso para realizar esta acción.';
    case 404: return 'El recurso solicitado no existe.';
    case 409: return 'La operación no está permitida en el estado actual.';
    case 422: return 'Los datos proporcionados no son válidos.';
    case 429: return 'Demasiadas solicitudes. Intenta más tarde.';
    default: return 'Ocurrió un error interno en el servidor.';
  }
}
