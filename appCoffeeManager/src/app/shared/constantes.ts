import type { EstadoPedido, NivelInventario } from '../core/models';

export interface InfoEstado {
  etiqueta: string;
  color: string;
  icono: string;
}

export const ESTADOS_PEDIDO: Record<EstadoPedido, InfoEstado> = {
  pendiente: { etiqueta: 'Pendiente', color: 'warning', icono: 'hourglass-outline' },
  en_preparacion: { etiqueta: 'En preparación', color: 'secondary', icono: 'flame-outline' },
  listo: { etiqueta: 'Listo para entregar', color: 'tertiary', icono: 'notifications-outline' },
  entregado: { etiqueta: 'Entregado', color: 'success', icono: 'checkmark-done-outline' },
  cancelado: { etiqueta: 'Cancelado', color: 'danger', icono: 'close-circle-outline' },
};

export const NIVELES_INVENTARIO: Record<NivelInventario, InfoEstado> = {
  disponible: { etiqueta: 'Disponible', color: 'success', icono: 'checkmark-circle-outline' },
  bajo: { etiqueta: 'Inventario bajo', color: 'warning', icono: 'warning-outline' },
  agotado: { etiqueta: 'Agotado', color: 'danger', icono: 'ban-outline' },
};

export const POR_PAGINA = 15;
