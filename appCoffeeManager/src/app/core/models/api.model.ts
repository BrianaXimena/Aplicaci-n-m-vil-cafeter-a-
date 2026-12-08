/** Estructura uniforme de todas las respuestas de la API Laravel. */
export interface ApiResponse<T> {
  message: string;
  statusCode: number;
  error: boolean;
  data: T;
}

export interface Paginacion {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

export interface Paginado<T> {
  items: T[];
  pagination: Paginacion;
}

/** Error normalizado por el interceptor de errores. */
export interface ApiError {
  status: number;
  message: string;
  /** Errores de validación (422): { campo: [mensajes] } */
  errores: Record<string, string[]> | null;
  data: unknown;
}

export type Filtros = Record<string, string | number | boolean | null | undefined>;
