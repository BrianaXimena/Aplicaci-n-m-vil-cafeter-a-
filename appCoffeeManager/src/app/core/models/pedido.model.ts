import type { Cliente } from './cliente.model';

export type EstadoPedido = 'pendiente' | 'en_preparacion' | 'listo' | 'entregado' | 'cancelado';

export interface DetallePedido {
  id: number;
  producto_id: number;
  nombre_producto: string;
  imagen?: string | null;
  producto_eliminado?: boolean;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
}

export interface AccionesPedido {
  editar: boolean;
  confirmar: boolean;
  marcar_listo: boolean;
  entregar: boolean;
  cancelar: boolean;
  eliminar: boolean;
}

export interface Pedido {
  id: number;
  folio: string;
  cliente_id: number;
  cliente?: Cliente;
  fecha: string;
  estado: EstadoPedido;
  estado_etiqueta: string;
  total: number;
  observaciones: string | null;
  inventario_descontado: boolean;
  productos_count?: number;
  articulos?: number;
  detalles?: DetallePedido[];
  confirmado_at: string | null;
  entregado_at: string | null;
  recibido_por: string | null;
  observaciones_entrega: string | null;
  cancelado_at: string | null;
  motivo_cancelacion: string | null;
  acciones: AccionesPedido;
  created_at: string;
}

export interface PedidoPayload {
  cliente_id: number;
  observaciones: string | null;
  confirmar?: boolean;
  productos: { producto_id: number; cantidad: number }[];
}

export interface DetallesPedidoRespuesta {
  pedido_id: number;
  folio: string;
  estado: EstadoPedido;
  detalles: DetallePedido[];
  articulos: number;
  total: number;
}

export interface EntregaPayload {
  recibido_por: string | null;
  observaciones_entrega: string | null;
}
