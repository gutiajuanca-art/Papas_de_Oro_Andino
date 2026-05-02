import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { getPedidosCliente, Pedido } from '../../lib/api';
import { ESTADO_CONFIG, formatCurrency, formatDate } from '../../lib/helpers';
import { useClienteSocket } from '../../hooks/useSocket';
import toast from 'react-hot-toast';

export default function MisPedidos() {
  const [params] = useSearchParams();
  const clienteId = params.get('client_id');

  const [activo, setActivo]       = useState<Pedido | null>(null);
  const [historial, setHistorial] = useState<Pedido[]>([]);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const cargar = async (silent = false) => {
    if (!clienteId) return;
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const res = await getPedidosCliente(clienteId);
      setActivo(res.data.activo);
      setHistorial(res.data.historial);
    } catch {
      toast.error('No se pudieron cargar los pedidos');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    cargar();
  }, [clienteId]);

  // WebSocket en vez de polling
  useClienteSocket(clienteId || '', (pedidoActualizado) => {
    if (['entregado', 'cancelado'].includes(pedidoActualizado.estado)) {
      setActivo(null);
      setHistorial((prev) => [pedidoActualizado, ...prev.slice(0, 4)]);
    } else {
      setActivo(pedidoActualizado);
    }
  });

  if (loading) {
    return (
      <div className="min-h-dvh bg-carbon-900 flex items-center justify-center">
        <div className="text-5xl animate-bounce">📦</div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-carbon-900 max-w-lg mx-auto">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-carbon-900/95 backdrop-blur border-b border-carbon-700 px-4 py-3 safe-top">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <a
              href={`/order?client_id=${clienteId}`}
              className="w-9 h-9 bg-carbon-800 rounded-xl flex items-center justify-center active:scale-90 transition-transform"
            >
              <ArrowLeft size={18} className="text-white" />
            </a>
            <h1 className="font-display font-bold text-white text-lg">Mis Pedidos</h1>
          </div>
          <button
            onClick={() => cargar(true)}
            disabled={refreshing}
            className="w-9 h-9 bg-carbon-800 rounded-xl flex items-center justify-center active:scale-90 transition-transform"
          >
            <RefreshCw size={16} className={`text-oro-400 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      <main className="px-4 pt-4 space-y-4 pb-12">
        {/* Banner deuda pendiente */}
        {(() => {
          const totalDeudaPendiente = [activo, ...historial]
            .filter((p): p is Pedido => p !== null && (p.deuda ?? 0) > 0)
            .reduce((sum, p) => sum + (p.deuda ?? 0), 0);
          return totalDeudaPendiente > 0 ? (
            <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 flex items-center justify-between">
              <div>
                <p className="text-red-400 font-semibold text-sm">Saldo pendiente</p>
                <p className="text-red-300/70 text-xs mt-0.5">Comunícate con el vendedor</p>
              </div>
              <span className="text-red-400 font-display font-black text-xl">
                {formatCurrency(totalDeudaPendiente)}
              </span>
            </div>
          ) : null;
        })()}

        {/* Banner pedido aceptado */}
        {activo?.estado === 'aceptado' && (
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-2xl p-4 text-center">
            <p className="text-blue-400 font-display font-bold text-xl">
              ✅ Tu pedido está siendo procesado
            </p>
            <p className="text-blue-400/70 text-sm mt-1">
              Pronto recibirás tu pedido
            </p>
          </div>
        )}

        {/* Pedido activo */}
        {activo && (
          <section>
            <h2 className="text-xs font-mono text-oro-500 uppercase tracking-widest mb-3">Pedido en curso</h2>
            <PedidoCard pedido={activo} destacado />
          </section>
        )}

        {/* Sin nada */}
        {!activo && historial.length === 0 && (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">📭</div>
            <p className="text-carbon-600">Aún no tienes pedidos</p>
            <a href={`/order?client_id=${clienteId}`} className="btn-oro inline-block mt-4">
              Hacer mi primer pedido
            </a>
          </div>
        )}

        {/* Historial */}
        {historial.length > 0 && (
          <section>
            <h2 className="text-xs font-mono text-carbon-600 uppercase tracking-widest mb-3">
              Últimos {historial.length} pedidos
            </h2>
            <div className="space-y-3">
              {historial.map((p) => <PedidoCard key={p.id} pedido={p} />)}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function PedidoCard({ pedido, destacado }: { pedido: Pedido; destacado?: boolean }) {
  const cfg = ESTADO_CONFIG[pedido.estado];
  const [expanded, setExpanded] = useState(destacado);

  return (
    <div
      className={`rounded-2xl border overflow-hidden transition-all ${
        destacado
          ? 'border-oro-500/50 bg-oro-500/5'
          : 'border-carbon-700 bg-carbon-800'
      }`}
    >
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full px-4 py-3 flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-3">
          <span className={`badge ${cfg.bg} ${cfg.color}`}>
            {cfg.icon} {cfg.label}
          </span>
          <span className="text-carbon-600 text-xs font-mono">
            #{pedido.id.slice(0, 8).toUpperCase()}
          </span>
        </div>
        <div className="text-right">
          <p className="text-oro-400 font-bold font-display">{formatCurrency(pedido.total)}</p>
          <p className="text-xs text-carbon-600">{formatDate(pedido.createdAt)}</p>
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-4 border-t border-carbon-700/50 pt-3 space-y-2">
          {pedido.tiempo_estimado && (
            <div className="bg-oro-500/10 border border-oro-500/20 rounded-xl px-3 py-2">
              <p className="text-oro-400 text-sm font-medium">
                🕐 Tiempo estimado: {pedido.tiempo_estimado} min
              </p>
            </div>
          )}

          {pedido.items.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span className="text-carbon-600">
                {item.cantidad}× {item.producto.nombre}
              </span>
              <span className="text-white font-medium">
                {formatCurrency(item.subtotal)}
              </span>
            </div>
          ))}

          <div className="border-t border-carbon-700 pt-2 flex justify-between">
            <span className="text-carbon-600 font-medium">Total</span>
            <span className="text-oro-400 font-bold">{formatCurrency(pedido.total)}</span>
          </div>

          {(pedido.monto_pagado ?? 0) > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-emerald-400">Pagado</span>
              <span className="text-emerald-400 font-medium">{formatCurrency(pedido.monto_pagado)}</span>
            </div>
          )}

          {(pedido.deuda ?? 0) > 0 && (
            <div className="flex justify-between text-sm border-t border-carbon-700 pt-2">
              <span className="text-red-400 font-medium">Saldo pendiente</span>
              <span className="text-red-400 font-bold">{formatCurrency(pedido.deuda)}</span>
            </div>
          )}

          {pedido.notas_admin && (
            <div className="bg-carbon-700 rounded-xl px-3 py-2 mt-1">
              <p className="text-xs text-carbon-600 mb-0.5">Nota del repartidor:</p>
              <p className="text-sm text-white">{pedido.notas_admin}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
