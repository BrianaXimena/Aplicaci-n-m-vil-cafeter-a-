import type { Aviso } from './aviso.model';
import type { Pedido } from './pedido.model';
import type { Producto } from './producto.model';

export interface Actividad {
  id: number;
  modulo: string;
  accion: string;
  descripcion: string;
  icono: string;
  fecha: string;
}

export interface Dashboard {
  indicadores: {
    total_productos: number;
    total_clientes: number;
    pedidos_pendientes: number;
    pedidos_en_proceso: number;
    pedidos_completados: number;
    pedidos_cancelados: number;
    productos_bajo_inventario: number;
    productos_agotados: number;
    ventas_hoy: number;
    avisos_activos: number;
  };
  productos_bajo_inventario: Producto[];
  pedidos_recientes: Pedido[];
  avisos_recientes: Aviso[];
  actividades: Actividad[];
}
