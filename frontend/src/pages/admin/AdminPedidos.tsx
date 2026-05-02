import { useEffect, useState } from 'react';
import {
  MapPin, ChevronDown, ChevronUp,
  Navigation, RefreshCw, Wifi, WifiOff,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getPedidos, actualizarEstado, registrarPago, getDeudaCliente, Pedido, EstadoPedido } from '../../lib/api';
import { ESTADO_CONFIG, SIGUIENTE_ESTADO, formatCurrency, formatDate } from '../../lib/helpers';
import { useAuthStore } from '../../hooks/useAuthStore';
import { useAdminSocket } from '../../hooks/useSocket';
import { usePedidosActivos } from '../../hooks/usePedidosActivos';

import { playNuevoPedido } from '../../lib/sounds';

const ESTADOS_FILTRO: { label: string; value: EstadoPedido | 'activos' }[] = [
  { label: 'Activos',     value: 'activos'   },
  { label: 'Pendiente',   value: 'pendiente' },
  { label: 'Aceptado',    value: 'aceptado'  },
  { label: 'Entregados',  value: 'entregado' },
  { label: 'Cancelados',  value: 'cancelado' },
];

export default function AdminPedidos() {
  const [pedidos, setPedidos]       = useState<Pedido[]>([]);
  const [filtro, setFiltro]         = useState<string>('activos');
  const [loading, setLoading]       = useState(true);
  const [connected, setConnected]   = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [page, setPage]             = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const token = useAuthStore((s) => s.token);
  const setCount  = usePedidosActivos((s) => s.setCount);
  const increment = usePedidosActivos((s) => s.increment);
  const decrement = usePedidosActivos((s) => s.decrement);

  const cargar = async (p = 1) => {
    try {
      const isActivos = filtro === 'activos';
      const estado = isActivos ? undefined : filtro as EstadoPedido;
      const limit = isActivos ? 100 : 20;
      const res = await getPedidos(estado, p, limit);
      const raw = res.data as any;
      let data: Pedido[] = Array.isArray(raw) ? raw : (raw?.data ?? []);
      if (isActivos) {
        data = data.filter((p) => !['entregado', 'cancelado'].includes(p.estado));
      }
      setPedidos(data);
      setTotalPages(raw?.totalPages ?? 1);
      if (isActivos) setCount(data.length);
    } catch {
      toast.error('Error cargando pedidos');
    } finally {
      setLoading(false);
    }
  };

  // WebSocket tiempo real
  useAdminSocket(
    // nuevo-pedido
    (pedido) => {
      playNuevoPedido();
      toast.success('🛒 Nuevo pedido recibido', { duration: 5000 });
      if (filtro === 'activos') {
        setPedidos((prev) => [pedido, ...prev]);
        increment();
      }
      setConnected(true);
      // Alerta si el cliente tiene deuda pendiente
      if (pedido.cliente_id) {
        getDeudaCliente(pedido.cliente_id).then((res) => {
          if (res.data.total_deuda > 0) {
            toast('⚠️ Este cliente tiene una deuda pendiente de ' + formatCurrency(res.data.total_deuda), {
              duration: 8000,
              style: { background: '#7f1d1d', color: '#fca5a5', border: '1px solid #f87171' },
            });
          }
        }).catch(() => {});
      }
    },
    // pedido-actualizado
    (pedido) => {
      setPedidos((prev) =>
        prev.map((p) => (p.id === pedido.id ? pedido : p)),
      );
      if (filtro === 'activos' && ['entregado', 'cancelado'].includes(pedido.estado)) {
        setPedidos((prev) => prev.filter((p) => p.id !== pedido.id));
        decrement();
      }
    },
  );

  // Marcar conectado cuando el token está disponible
  useEffect(() => {
    if (token) setConnected(true);
  }, [token]);

  // Recargar cuando cambia el filtro o la página
  useEffect(() => { setPage(1); cargar(1); }, [filtro]);
  useEffect(() => { if (page > 1) { setLoading(true); cargar(page); } }, [page]);

  const cambiarEstado = async (
    pedidoId: string,
    nuevoEstado: EstadoPedido,
    extras?: { tiempo_estimado?: number; notas_admin?: string },
  ) => {
    setUpdatingId(pedidoId);
    try {
      const res = await actualizarEstado(pedidoId, nuevoEstado, extras);
      setPedidos((prev) => prev.map((p) => p.id === pedidoId ? res.data : p));
      toast.success(`Estado → ${ESTADO_CONFIG[nuevoEstado].label}`);
      if (filtro === 'activos' && ['entregado', 'cancelado'].includes(nuevoEstado)) {
        setPedidos((prev) => prev.filter((p) => p.id !== pedidoId));
        decrement();
      }
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Error al actualizar estado');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="px-4 pt-4 pb-2">
      {/* Header bar */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h2 className="font-display font-bold text-white text-xl">Pedidos</h2>
          <span className={`flex items-center gap-1 text-xs font-mono px-2 py-0.5 rounded-full ${
            connected ? 'bg-green-500/10 text-green-400' : 'bg-carbon-700 text-carbon-600'
          }`}>
            {connected ? <Wifi size={10} /> : <WifiOff size={10} />}
            {connected ? 'Live' : 'Offline'}
          </span>
        </div>
        <button
          onClick={() => { setLoading(true); cargar(page); }}
          className="w-9 h-9 bg-carbon-800 rounded-xl flex items-center justify-center active:scale-90 transition-transform"
        >
          <RefreshCw size={15} className={`text-oro-400 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Filtros */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-4 scrollbar-hide">
        {ESTADOS_FILTRO.map((f) => (
          <button
            key={f.value}
            onClick={() => setFiltro(f.value)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
              filtro === f.value
                ? 'bg-oro-500 text-carbon-900'
                : 'bg-carbon-800 text-carbon-600 border border-carbon-700'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Lista */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <RefreshCw size={24} className="animate-spin text-oro-500" />
        </div>
      ) : pedidos.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-4xl mb-3">📭</div>
          <p className="text-carbon-600">No hay pedidos en esta categoría</p>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {(pedidos ?? []).map((p) => (
              <PedidoAdminCard
                key={p.id}
                pedido={p}
                updating={updatingId === p.id}
                onCambiarEstado={cambiarEstado}
                onPagoRegistrado={(pedidoActualizado) => {
                  setPedidos((prev) =>
                    prev.map((x) => (x.id === pedidoActualizado.id ? pedidoActualizado : x))
                  );
                }}
              />
            ))}
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4 pb-4">
              <button
                onClick={() => setPage((p) => p - 1)}
                disabled={page === 1}
                className="px-4 py-2 bg-carbon-800 border border-carbon-700 rounded-xl text-sm text-carbon-600 disabled:opacity-40 active:scale-95 transition-transform"
              >
                ← Anterior
              </button>
              <span className="text-xs font-mono text-carbon-600">
                {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={page === totalPages}
                className="px-4 py-2 bg-carbon-800 border border-carbon-700 rounded-xl text-sm text-carbon-600 disabled:opacity-40 active:scale-95 transition-transform"
              >
                Siguiente →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ── Tarjeta de pedido para el admin ───────────────────────────
function PedidoAdminCard({
  pedido,
  updating,
  onCambiarEstado,
  onPagoRegistrado,
}: {
  pedido: Pedido;
  updating: boolean;
  onCambiarEstado: (id: string, estado: EstadoPedido, extras?: any) => void;
  onPagoRegistrado: (pedidoActualizado: Pedido) => void;
}) {
  const [expanded, setExpanded]           = useState(pedido.estado === 'pendiente');
  const [nota, setNota]                   = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [pagoModal, setPagoModal]         = useState(false);
  const [montoPago, setMontoPago]         = useState('');
  const [registrando, setRegistrando]     = useState(false);

  const cfg = ESTADO_CONFIG[pedido.estado];
  const siguiente = SIGUIENTE_ESTADO[pedido.estado];

  const FABRICA_LAT = -13.457961;
  const FABRICA_LNG = -72.150176;

  const mapsUrl = pedido.cliente?.lat && pedido.cliente?.lng
    ? `https://www.google.com/maps/dir/?api=1&origin=${FABRICA_LAT},${FABRICA_LNG}&destination=${pedido.cliente.lat},${pedido.cliente.lng}&travelmode=driving`
    : null;


  return (
    <div className={`rounded-2xl border overflow-hidden ${
      pedido.estado === 'pendiente'
        ? 'border-oro-500/50 bg-oro-500/5 animate-pulse-subtle'
        : 'border-carbon-700 bg-carbon-800'
    }`}>
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full px-4 py-3 flex items-start justify-between text-left"
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`badge ${cfg.bg} ${cfg.color} text-xs`}>
              {cfg.icon} {cfg.label}
            </span>
            <span className="text-xs font-mono text-carbon-600">
              #{pedido.id.slice(0, 8).toUpperCase()}
            </span>
          </div>
          <p className="text-white font-semibold mt-1.5 truncate">
            {pedido.cliente?.nombre || 'Cliente'}
          </p>
          <p className="text-sm text-carbon-400 truncate flex items-center gap-1 mt-0.5">
            <MapPin size={12} className="text-oro-400 flex-shrink-0" /> {pedido.cliente?.direccion}
          </p>
        </div>
        <div className="text-right ml-3 flex-shrink-0">
          <p className="text-oro-400 font-bold font-display">{formatCurrency(pedido.total)}</p>
          <p className="text-xs text-carbon-600">{formatDate(pedido.createdAt)}</p>
          {expanded
            ? <ChevronUp size={14} className="text-carbon-600 ml-auto mt-1" />
            : <ChevronDown size={14} className="text-carbon-600 ml-auto mt-1" />
          }
        </div>
      </button>

      {expanded && (
        <div className="border-t border-carbon-700/50 px-4 pb-4 pt-3 space-y-4">
          {/* Resumen de pago */}
          <div className="bg-carbon-700/50 border border-carbon-700 rounded-xl px-4 py-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-carbon-400 text-xs font-semibold uppercase tracking-wider">Resumen de pago</span>
              <span className="text-carbon-400 text-xs">Total: {formatCurrency(pedido.total)}</span>
            </div>
            {(pedido.monto_pagado ?? 0) > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-emerald-400 text-sm font-medium">Pagado</span>
                <span className="text-emerald-400 font-bold">{formatCurrency(pedido.monto_pagado)}</span>
              </div>
            )}
            {(pedido.deuda ?? pedido.total) > 0 ? (
              <div className="flex items-center justify-between">
                <span className="text-red-400 text-sm font-medium">Debe</span>
                <span className="text-red-400 font-display font-black text-xl">{formatCurrency(pedido.deuda ?? pedido.total)}</span>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <span className="text-emerald-400 text-sm font-medium">Saldado</span>
                <span className="text-emerald-400 text-sm">Sin deuda pendiente</span>
              </div>
            )}
          </div>

          {/* Botón registrar pago */}
          {!['entregado', 'cancelado'].includes(pedido.estado) && (
            <button
              onClick={() => { setPagoModal(true); setMontoPago(''); }}
              className="w-full flex items-center justify-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-4 py-2.5 rounded-xl text-sm font-medium active:scale-95 transition-transform"
            >
              💵 Registrar pago
            </button>
          )}

          {/* Modal pago inline */}
          {pagoModal && (
            <div className="bg-carbon-700 border border-carbon-600 rounded-xl p-4 space-y-3">
              <p className="text-white font-semibold text-sm">Registrar pago</p>
              <div className="space-y-1">
                <label className="text-xs text-carbon-400">¿Cuánto pagó? (S/)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={montoPago}
                  onChange={(e) => setMontoPago(e.target.value)}
                  placeholder="0.00"
                  className="input text-sm"
                />
              </div>
              {(pedido.deuda ?? pedido.total) > 0 && (
                <button
                  onClick={() => setMontoPago((pedido.deuda ?? pedido.total).toFixed(2))}
                  className="w-full text-xs text-emerald-400 border border-emerald-500/30 rounded-lg px-3 py-1.5 bg-emerald-500/5 active:scale-95 transition-transform"
                >
                  Pago completo ({formatCurrency(pedido.deuda ?? pedido.total)})
                </button>
              )}
              <div className="flex gap-2">
                <button
                  onClick={() => setPagoModal(false)}
                  className="btn-ghost flex-1 text-sm py-2"
                >
                  Cancelar
                </button>
                <button
                  disabled={registrando || !montoPago || Number(montoPago) <= 0}
                  onClick={async () => {
                    setRegistrando(true);
                    try {
                      const res = await registrarPago(pedido.id, Number(montoPago));
                      onPagoRegistrado(res.data);
                      setPagoModal(false);
                      toast.success(`Pago de ${formatCurrency(Number(montoPago))} registrado`);
                    } catch (e: any) {
                      toast.error(e.response?.data?.message || 'Error al registrar pago');
                    } finally {
                      setRegistrando(false);
                    }
                  }}
                  className="btn-oro flex-1 text-sm py-2 flex items-center justify-center gap-2"
                >
                  {registrando ? '...' : 'Registrar'}
                </button>
              </div>
            </div>
          )}

          {/* Items */}
          <div className="space-y-1.5">
            {(pedido.items ?? []).map((item) => (
              <div key={item.id} className="flex justify-between text-sm">
                <span className="text-carbon-600">{item.cantidad}× {item.producto.nombre}</span>
                <span className="text-white font-medium">{formatCurrency(item.subtotal)}</span>
              </div>
            ))}
            <div className="border-t border-carbon-700 pt-1.5 flex justify-between font-semibold">
              <span className="text-carbon-600">Total</span>
              <span className="text-oro-400">{formatCurrency(pedido.total)}</span>
            </div>
          </div>

          {/* Nota del cliente */}
          {pedido.notas && (
            <div className="bg-carbon-700 rounded-xl px-3 py-2">
              <p className="text-xs text-carbon-600 mb-0.5">Nota del cliente:</p>
              <p className="text-sm text-white">{pedido.notas}</p>
            </div>
          )}

          {/* Botón Google Maps */}
          {mapsUrl && (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 bg-blue-500/10 border border-blue-500/30 text-blue-400 px-4 py-2.5 rounded-xl text-sm font-medium active:scale-95 transition-transform"
            >
              <Navigation size={16} />
              Cómo llegar ({pedido.cliente?.nombre})
            </a>
          )}

          {/* Nota admin */}
          {siguiente && (
            <div>
              <label className="text-xs text-carbon-600 block mb-1">Nota para el cliente (opcional)</label>
              <input
                value={nota}
                onChange={(e) => setNota(e.target.value)}
                className="input py-2 text-sm"
                placeholder="ej: En 10 min llegamos..."
              />
            </div>
          )}

          {/* Acciones */}
          <div className="flex gap-2">
            {siguiente && (
              <button
                onClick={() => onCambiarEstado(pedido.id, siguiente, {
                  notas_admin: nota || undefined,
                })}
                disabled={updating}
                className="btn-oro flex-1 flex items-center justify-center gap-2 text-sm"
              >
                {updating ? '...' : `${ESTADO_CONFIG[siguiente].icon} ${ESTADO_CONFIG[siguiente].label}`}
              </button>
            )}

            {!['entregado', 'cancelado'].includes(pedido.estado) && (
              confirmCancel ? (
                <button
                  onClick={() => { onCambiarEstado(pedido.id, 'cancelado'); setConfirmCancel(false); }}
                  className="bg-red-500/20 border border-red-500/40 text-red-400 px-3 py-2 rounded-xl text-sm font-medium"
                >
                  ¿Confirmar?
                </button>
              ) : (
                <button
                  onClick={() => setConfirmCancel(true)}
                  className="bg-carbon-700 text-carbon-600 px-3 py-2 rounded-xl text-sm"
                >
                  Cancelar
                </button>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}
