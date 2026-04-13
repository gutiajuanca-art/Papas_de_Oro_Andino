import { EstadoPedido } from '../lib/api';

export const ESTADO_CONFIG: Record<
  EstadoPedido,
  { label: string; color: string; bg: string; icon: string }
> = {
  pendiente:  { label: 'Pendiente',   color: 'text-yellow-400',  bg: 'bg-yellow-400/10',  icon: '⏳' },
  aceptado:   { label: 'Aceptado',    color: 'text-blue-400',    bg: 'bg-blue-400/10',    icon: '✅' },
  en_proceso: { label: 'En proceso',  color: 'text-purple-400',  bg: 'bg-purple-400/10',  icon: '🔧' },
  en_camino:  { label: 'En camino',   color: 'text-oro-400',     bg: 'bg-oro-400/10',     icon: '🚚' },
  pagado:     { label: 'Pagado',      color: 'text-emerald-400', bg: 'bg-emerald-400/10', icon: '💰' },
  entregado:  { label: 'Entregado',   color: 'text-green-400',   bg: 'bg-green-400/10',   icon: '🎉' },
  cancelado:  { label: 'Cancelado',   color: 'text-red-400',     bg: 'bg-red-400/10',     icon: '❌' },
};

export const SIGUIENTE_ESTADO: Partial<Record<EstadoPedido, EstadoPedido>> = {
  pendiente:  'aceptado',
  aceptado:   'en_proceso',
  en_proceso: 'en_camino',
  en_camino:  'pagado',
  pagado:     'entregado',
};

export const formatCurrency = (n: number) =>
  `S/ ${n.toFixed(2)}`;

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('es-PE', {
    day: '2-digit', month: 'short',
    hour: '2-digit', minute: '2-digit',
  });
