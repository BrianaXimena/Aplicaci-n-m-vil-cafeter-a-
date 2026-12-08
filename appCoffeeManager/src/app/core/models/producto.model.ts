export type NivelInventario = 'disponible' | 'bajo' | 'agotado';
export type EstadoProducto = 'activo' | 'inactivo';

export interface Categoria {
  id: number;
  nombre: string;
  descripcion: string | null;
  icono: string;
  productos_count?: number;
}

export interface Producto {
  id: number;
  nombre: string;
  descripcion: string | null;
  categoria_id: number;
  categoria?: Categoria;
  precio: number;
  existencias: number;
  stock_minimo: number;
  imagen: string | null;
  estado: EstadoProducto;
  nivel_inventario: NivelInventario;
  eliminado: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductoPayload {
  nombre: string;
  descripcion: string | null;
  categoria_id: number;
  precio: number;
  existencias: number;
  stock_minimo: number;
  estado: EstadoProducto;
}

export type OperacionInventario = 'entrada' | 'salida' | 'ajuste';
