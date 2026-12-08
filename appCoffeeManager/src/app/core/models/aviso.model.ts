export type TipoAviso = 'aviso' | 'promocion';

export interface Aviso {
  id: number;
  titulo: string;
  descripcion: string;
  tipo: TipoAviso;
  fecha: string;
  vigente_hasta: string | null;
  activo: boolean;
  vigente: boolean;
  created_at: string;
}

export interface AvisoPayload {
  titulo: string;
  descripcion: string;
  tipo: TipoAviso;
  fecha: string;
  vigente_hasta: string | null;
  activo: boolean;
}
