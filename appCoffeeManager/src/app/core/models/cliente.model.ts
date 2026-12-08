export interface Cliente {
  id: number;
  nombre: string;
  telefono: string;
  email: string | null;
  direccion: string | null;
  pedidos_count?: number;
  fecha_registro: string;
  updated_at: string;
}

export interface ClientePayload {
  nombre: string;
  telefono: string;
  email: string | null;
  direccion: string | null;
}
