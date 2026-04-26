import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ShoppingCart, Plus, Minus, Trash2, ChevronRight,
  Package, ClipboardList, Loader2, ArrowLeft, Sun, Moon,
} from 'lucide-react';
import { useDarkMode } from '../../hooks/useDarkMode';
import { useDraggableFab } from '../../hooks/useDraggableFab';
import { useInstallPrompt } from '../../hooks/useInstallPrompt';
import {
  getClientePublic, getCatalogo, createPedido, validarDni, getCategoriasPublic,
  getTenantPublicConfig,
  Cliente, Producto, Categoria, TenantPublicConfig,
} from '../../lib/api';
import { useCartStore, getItemPrecio, CartItem } from '../../hooks/useCartStore';
import { formatCurrency } from '../../lib/helpers';

type View = 'catalogo' | 'carrito';

interface PedidoResumen {
  items: CartItem[];
  total: number;
}

export default function OrderPage() {
  const [params] = useSearchParams();
  const clienteId = params.get('client_id');

  const [cliente, setCliente]             = useState<Cliente | null>(null);
  const [tenantConfig, setTenantConfig]   = useState<TenantPublicConfig | null>(null);
  const [productos, setProductos]       = useState<Producto[]>([]);
  const [categorias, setCategorias]     = useState<Categoria[]>([]);
  const [categoriaActiva, setCategoriaActiva] = useState<string>('');
  const { dark, toggle: toggleTheme } = useDarkMode();
  const fab = useDraggableFab();
  const { canInstall, isIOS, install, isInstalled } = useInstallPrompt();
  const [view, setView]                 = useState<View>('catalogo');
  const [notas, setNotas]           = useState('');
  const [loading, setLoading]       = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pedidoOk, setPedidoOk]     = useState(false);
  const [pedidoResumen, setPedidoResumen] = useState<PedidoResumen | null>(null);

  // Cargar config pública del tenant al montar (sin auth, para logo y nombre)
  useEffect(() => {
    getTenantPublicConfig()
      .then((r) => {
        console.log('[tenant config]', r.data);
        setTenantConfig(r.data);
      })
      .catch((e) => console.error('[tenant config] error', e));
  }, []);

  // ── DNI auth ──────────────────────────────────────────────────
  const [dniVerificado, setDniVerificado] = useState(false);
  const [dniInput, setDniInput]           = useState('');
  const [dniError, setDniError]           = useState('');
  const [dniLoading, setDniLoading]       = useState(false);

  useEffect(() => {
    if (clienteId && sessionStorage.getItem(`dni_ok_${clienteId}`)) {
      setDniVerificado(true);
    }
  }, [clienteId]);

  const handleDni = async () => {
    if (dniInput.length < 7) return;
    setDniLoading(true);
    setDniError('');
    try {
      const res = await validarDni(clienteId!, dniInput);
      setCliente(res.data);
      sessionStorage.setItem(`dni_ok_${clienteId}`, '1');
      setDniVerificado(true);
    } catch {
      setDniError('DNI incorrecto. Intenta de nuevo.');
    } finally {
      setDniLoading(false);
    }
  };

  const { items, add, remove, update, clear, total, count, setCliente: setCartCliente, syncProductos } = useCartStore();

  const clienteRef = useRef<Cliente | null>(null);

  const cargarCatalogo = async (margen: number) => {
    try {
      const r = await getCatalogo(margen);
      setProductos(r.data);
      syncProductos(r.data);
    } catch {
      // silent — no interrumpir al usuario con toast en polling
    }
  };

  useEffect(() => {
    if (!clienteId || !dniVerificado) return;

    const initLoad = async () => {
      try {
        let c = cliente;
        if (!c) {
          const cRes = await getClientePublic(clienteId);
          c = cRes.data;
          setCliente(c);
        }
        clienteRef.current = c;
        setCartCliente(c.id);
        const [pRes, catsRes] = await Promise.all([
          getCatalogo(c.margen),
          getCategoriasPublic(),
        ]);
        setProductos(pRes.data);
        syncProductos(pRes.data);
        setCategorias(catsRes.data);
      } catch {
        toast.error('No se pudo cargar el catálogo');
      } finally {
        setLoading(false);
      }
    };

    initLoad();
  }, [clienteId, dniVerificado]);

  // Polling cada 60s para precios en tiempo real
  useEffect(() => {
    if (!dniVerificado) return;
    const interval = setInterval(() => {
      if (clienteRef.current) {
        cargarCatalogo(clienteRef.current.margen);
      }
    }, 60_000);
    return () => clearInterval(interval);
  }, [dniVerificado]);

  // Mantener clienteRef actualizado
  useEffect(() => {
    clienteRef.current = cliente;
  }, [cliente]);

  const handlePedido = async () => {
    if (!cliente || items.length === 0) return;
    setSubmitting(true);
    const resumenItems = [...items];
    const resumenTotal = total();
    try {
      await createPedido({
        cliente_id: cliente.id,
        items: items.map((i) => ({ producto_id: i.producto.id, cantidad: i.cantidad })),
        notas,
      });
      clear();
      setPedidoResumen({ items: resumenItems, total: resumenTotal });
      setPedidoOk(true);
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Error al enviar pedido');
    } finally {
      setSubmitting(false);
    }
  };

  if (!clienteId) return <ErrorScreen msg="QR inválido. Escanea el código correcto." />;
  if (!dniVerificado) return (
    <DniScreen
      dniInput={dniInput}
      dniError={dniError}
      dniLoading={dniLoading}
      onChange={setDniInput}
      onSubmit={handleDni}
    />
  );
  if (loading)  return <LoadingScreen />;
  if (!cliente) return <ErrorScreen msg="Cliente no encontrado." />;
  if (pedidoOk) return (
    <SuccessScreen
      nombre={cliente.nombre}
      resumen={pedidoResumen}
      onBack={() => { setPedidoOk(false); setView('catalogo'); }}
      clienteId={clienteId ?? ''}
    />
  );

  console.log('[logo_url]', tenantConfig?.logo_url);

  // Categorías con productos activos en el catálogo
  const catsEnCatalogo = [...new Set(productos.map((p) => p.categoria || 'Otros'))];
  // Usar categorías oficiales si existen, fallback a derivadas del catálogo
  const chipsCategoria = categorias.length > 0
    ? categorias.filter((c) => catsEnCatalogo.includes(c.nombre))
    : catsEnCatalogo.map((n) => ({ id: n, nombre: n } as Categoria));

  const productosFiltrados = categoriaActiva
    ? productos.filter((p) => (p.categoria || 'Otros') === categoriaActiva)
    : productos;
  const gruposCats = categoriaActiva
    ? [categoriaActiva]
    : catsEnCatalogo;

  // Calcular ahorro total mayorista en el carrito
  const ahorroTotal = items.reduce((acc, item) => {
    const p = item.producto;
    if (
      p.precio_mayorista_final &&
      p.min_cantidad_mayorista &&
      item.cantidad >= p.min_cantidad_mayorista
    ) {
      return acc + (p.precio_final - p.precio_mayorista_final) * item.cantidad;
    }
    return acc;
  }, 0);

  return (
    <div className="min-h-dvh bg-carbon-900 flex flex-col max-w-lg mx-auto">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-carbon-900/95 backdrop-blur border-b border-carbon-700 safe-top">
        <div className="px-4 pt-4 pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {tenantConfig?.logo_url && (
              <img
                src={tenantConfig.logo_url}
                alt="logo"
                className="h-10 w-auto rounded-xl object-cover flex-shrink-0"
                onError={(e) => {
                  console.error('[logo] imagen no cargó:', tenantConfig.logo_url);
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
            )}
            <div className="min-w-0">
              <p className="text-xs text-carbon-600 font-mono truncate">
                {tenantConfig?.nombre || 'Papas de Oro Andino'}
              </p>
              <h1 className="font-display font-bold text-white text-lg leading-tight truncate">
                {cliente.nombre}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {canInstall && !isInstalled && (
              <button
                onClick={isIOS ? undefined : install}
                title={isIOS ? 'Toca Compartir → Añadir a inicio' : 'Instalar app'}
                className="bg-carbon-800 p-2.5 rounded-xl border border-carbon-700 active:scale-95 transition-transform text-base leading-none"
                aria-label="Instalar app"
              >
                📲
              </button>
            )}
            <button
              onClick={toggleTheme}
              className="bg-carbon-800 p-2.5 rounded-xl border border-carbon-700 active:scale-95 transition-transform"
              aria-label="Cambiar tema"
            >
              {dark ? <Sun size={18} className="text-oro-400" /> : <Moon size={18} className="text-oro-400" />}
            </button>
            <button
              onClick={() => setView(view === 'catalogo' ? 'carrito' : 'catalogo')}
              className="relative bg-carbon-800 p-3 rounded-xl border border-carbon-700 active:scale-95 transition-transform"
            >
              {view === 'catalogo' ? <ShoppingCart size={20} className="text-oro-400" /> : <Package size={20} className="text-oro-400" />}
              {count() > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-oro-500 text-carbon-900 text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
                  {count()}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mt-3">
          {(['catalogo', 'carrito'] as View[]).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
                view === v
                  ? 'bg-oro-500 text-carbon-900'
                  : 'bg-carbon-800 text-carbon-600'
              }`}
            >
              {v === 'catalogo' ? '🛍 Catálogo' : `🛒 Carrito${count() > 0 ? ` (${count()})` : ''}`}
            </button>
          ))}
        </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto pb-32">
        {view === 'catalogo' ? (
          <div className="px-4 pt-4 space-y-6">
            {/* Chips de categoría */}
            {chipsCategoria.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-hide">
                <button
                  onClick={() => setCategoriaActiva('')}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all flex-shrink-0 ${
                    !categoriaActiva ? 'bg-oro-500 text-carbon-900' : 'bg-carbon-700 text-carbon-500'
                  }`}
                >
                  Todos
                </button>
                {chipsCategoria.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setCategoriaActiva(categoriaActiva === c.nombre ? '' : c.nombre)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all flex-shrink-0 ${
                      categoriaActiva === c.nombre ? 'bg-oro-500 text-carbon-900' : 'bg-carbon-700 text-carbon-500'
                    }`}
                  >
                    {c.nombre}
                  </button>
                ))}
              </div>
            )}
            {gruposCats.map((cat) => (
              <section key={cat}>
                <h2 className="text-xs font-mono text-carbon-600 uppercase tracking-widest mb-3">{cat}</h2>
                <div className="space-y-2">
                  {productosFiltrados
                    .filter((p) => (p.categoria || 'Otros') === cat)
                    .map((p) => {
                      const inCart = items.find((i) => i.producto.id === p.id);
                      return (
                        <div key={p.id} className="card flex items-center gap-3">
                          {p.imagen_url ? (
                            <img src={p.imagen_url} className="w-12 h-12 rounded-xl object-cover flex-shrink-0" alt={p.nombre} />
                          ) : (
                            <div className="w-12 h-12 bg-carbon-700 rounded-xl flex items-center justify-center text-2xl flex-shrink-0">
                              {p.categoria === 'Papas' ? '🥔' : p.categoria === 'Chifles' ? '🌿' : '🍟'}
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold text-white text-sm leading-tight">{p.nombre}</p>
                            {p.descripcion && <p className="text-xs text-carbon-600 mt-0.5">{p.descripcion}</p>}
                            <p className="text-oro-400 font-bold mt-1">{formatCurrency(p.precio_final)}</p>
                            {p.precio_mayorista_final && p.min_cantidad_mayorista && (
                              <p className="text-xs text-green-400 mt-0.5">
                                🏷️ {formatCurrency(p.precio_mayorista_final)}/u desde {p.min_cantidad_mayorista} unid.
                              </p>
                            )}
                            {p.stock <= 10 && p.stock > 0 ? (
                              <p className="text-xs text-amber-400 font-semibold mt-1">
                                ⚠️ Solo {p.stock} disponibles
                              </p>
                            ) : p.stock > 10 ? (
                              <p className="text-xs text-green-500 mt-1">
                                ✓ {p.stock} en stock
                              </p>
                            ) : null}
                          </div>
                          {inCart ? (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => update(p.id, inCart.cantidad - 1)}
                                className="w-8 h-8 bg-carbon-700 rounded-lg flex items-center justify-center active:scale-90 transition-transform"
                              >
                                <Minus size={14} className="text-white" />
                              </button>
                              <input
                                type="number"
                                min="1"
                                value={inCart.cantidad}
                                onChange={(e) => {
                                  const val = parseInt(e.target.value);
                                  if (!isNaN(val) && val > 0) update(p.id, val);
                                }}
                                className="w-14 text-center text-white font-bold bg-carbon-700 rounded-lg border border-carbon-600 focus:border-oro-500 focus:outline-none py-1 text-sm"
                                onClick={(e) => (e.target as HTMLInputElement).select()}
                              />
                              <button
                                onClick={() => add(p)}
                                className="w-8 h-8 bg-oro-500 rounded-lg flex items-center justify-center active:scale-90 transition-transform"
                              >
                                <Plus size={14} className="text-carbon-900" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => add(p)}
                              className="w-9 h-9 bg-oro-500/20 border border-oro-500/40 rounded-xl flex items-center justify-center active:scale-90 transition-transform"
                            >
                              <Plus size={18} className="text-oro-400" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                </div>
              </section>
            ))}
          </div>
        ) : (
          /* CARRITO */
          <div className="px-4 pt-4 space-y-3">
            {items.length === 0 ? (
              <div className="text-center py-16">
                <div className="text-5xl mb-4">🛒</div>
                <p className="text-carbon-600">Tu carrito está vacío</p>
                <button onClick={() => setView('catalogo')} className="btn-ghost mt-4 text-sm">
                  Ver catálogo
                </button>
              </div>
            ) : (
              <>
                <button
                  onClick={() => setView('catalogo')}
                  className="flex items-center gap-1.5 text-sm text-carbon-400 hover:text-white transition-colors mb-1"
                >
                  <ArrowLeft size={15} />
                  Seguir comprando
                </button>
                {items.map((item) => {
                  const precioEfectivo = getItemPrecio(item);
                  const p = item.producto;
                  const usaMayorista =
                    p.precio_mayorista_final &&
                    p.min_cantidad_mayorista &&
                    item.cantidad >= p.min_cantidad_mayorista;
                  const subtotal = precioEfectivo * item.cantidad;
                  const ahorro = usaMayorista
                    ? (p.precio_final - p.precio_mayorista_final!) * item.cantidad
                    : 0;

                  return (
                    <div key={item.producto.id} className="card flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-white text-sm">{p.nombre}</p>
                        <div className="mt-0.5">
                          {usaMayorista ? (
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-carbon-600 text-xs line-through">{formatCurrency(p.precio_final)}/u</span>
                              <span className="text-green-400 text-sm font-bold">{formatCurrency(p.precio_mayorista_final!)}/u</span>
                              <span className="text-xs text-green-400 bg-green-400/10 px-1.5 py-0.5 rounded-full">🏷️ Mayorista</span>
                            </div>
                          ) : (
                            <span className="text-oro-400 text-sm">{formatCurrency(p.precio_final)}/u</span>
                          )}
                          <p className="text-oro-400 text-sm font-bold mt-0.5">
                            × {item.cantidad} = {formatCurrency(subtotal)}
                          </p>
                          {ahorro > 0 && (
                            <p className="text-green-400 text-xs mt-0.5">Ahorro: {formatCurrency(ahorro)}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => update(item.producto.id, item.cantidad - 1)} className="w-8 h-8 bg-carbon-700 rounded-lg flex items-center justify-center">
                          <Minus size={14} className="text-white" />
                        </button>
                        <input
                          type="number"
                          min="1"
                          value={item.cantidad}
                          onChange={(e) => {
                            const val = parseInt(e.target.value);
                            if (!isNaN(val) && val > 0) update(item.producto.id, val);
                          }}
                          className="w-14 text-center text-white font-bold bg-carbon-700 rounded-lg border border-carbon-600 focus:border-oro-500 focus:outline-none py-1 text-sm"
                          onClick={(e) => (e.target as HTMLInputElement).select()}
                        />
                        <button onClick={() => add(item.producto)} className="w-8 h-8 bg-oro-500 rounded-lg flex items-center justify-center">
                          <Plus size={14} className="text-carbon-900" />
                        </button>
                        <button onClick={() => remove(item.producto.id)} className="w-8 h-8 bg-red-500/10 rounded-lg flex items-center justify-center ml-1">
                          <Trash2 size={14} className="text-red-400" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                <textarea
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                  placeholder="Notas para tu pedido (opcional)..."
                  className="input resize-none h-20 mt-2"
                />
              </>
            )}
          </div>
        )}
      </main>

      {/* Footer fijo con total y botón */}
      {view === 'carrito' && items.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 max-w-lg mx-auto bg-carbon-800 border-t border-carbon-700 px-4 pt-4 pb-6 safe-bottom">
          <div className="bg-carbon-700 rounded-xl px-4 py-3 mb-3">
            <div className="flex items-center justify-between mb-1">
              <p className="text-carbon-500 text-xs">{items.length} producto{items.length > 1 ? 's' : ''} · {count()} unidades</p>
              {ahorroTotal > 0 && (
                <p className="text-green-400 text-xs font-semibold">Ahorro total: {formatCurrency(ahorroTotal)}</p>
              )}
            </div>
            <div className="flex items-baseline justify-between">
              <p className="text-carbon-400 text-sm">💳 Total a pagar</p>
              <p className="text-oro-400 font-display font-black text-3xl">{formatCurrency(total())}</p>
            </div>
          </div>
          <button
            onClick={handlePedido}
            disabled={submitting}
            className="btn-oro w-full flex items-center justify-center gap-2 text-base"
          >
            {submitting ? <Loader2 size={18} className="animate-spin" /> : <ChevronRight size={18} />}
            {submitting ? 'Enviando pedido...' : 'Confirmar pedido'}
          </button>
        </div>
      )}

      {/* FAB arrastrable para ver mis pedidos */}
      {fab.mounted && (
        <div
          {...fab.handlers}
          onClick={() => { if (!fab.wasDragged()) window.location.href = `/mis-pedidos?client_id=${clienteId}`; }}
          role="button"
          aria-label="Mis pedidos"
          style={{ left: fab.pos.x, top: fab.pos.y }}
          className="fixed z-30 touch-none select-none cursor-grab active:cursor-grabbing bg-carbon-800 border border-carbon-700 p-2.5 rounded-2xl shadow-xl flex items-center gap-1.5 text-xs text-white"
        >
          <ClipboardList size={16} className="text-oro-400" />
          <span className="font-medium">Mis pedidos</span>
        </div>
      )}
    </div>
  );
}

function DniScreen({
  dniInput, dniError, dniLoading, onChange, onSubmit,
}: {
  dniInput: string;
  dniError: string;
  dniLoading: boolean;
  onChange: (v: string) => void;
  onSubmit: () => void;
}) {
  return (
    <div className="min-h-dvh bg-carbon-900 flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          <div className="text-6xl mb-4">🥔</div>
          <h1 className="font-display text-2xl font-bold text-white">Papas de Oro Andino</h1>
          <p className="text-carbon-600 mt-2 text-sm">Ingresa tu DNI para continuar</p>
        </div>

        <div className="card space-y-4">
          <input
            type="number"
            inputMode="numeric"
            maxLength={8}
            value={dniInput}
            onChange={(e) => onChange(e.target.value.slice(0, 8))}
            onKeyDown={(e) => e.key === 'Enter' && onSubmit()}
            placeholder="12345678"
            className="input text-center text-2xl font-mono tracking-widest"
            autoFocus
          />
          {dniError && (
            <p className="text-red-400 text-sm text-center">{dniError}</p>
          )}
          <button
            onClick={onSubmit}
            disabled={dniLoading || dniInput.length < 7}
            className="btn-oro w-full flex items-center justify-center gap-2"
          >
            {dniLoading && <Loader2 size={16} className="animate-spin" />}
            {dniLoading ? 'Verificando...' : 'Entrar'}
          </button>
        </div>
      </div>
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="min-h-dvh bg-carbon-900 flex items-center justify-center">
      <div className="text-center">
        <div className="text-5xl mb-4 animate-bounce">🥔</div>
        <p className="text-carbon-600 font-mono text-sm">Cargando catálogo...</p>
      </div>
    </div>
  );
}

function ErrorScreen({ msg }: { msg: string }) {
  return (
    <div className="min-h-dvh bg-carbon-900 flex items-center justify-center px-6">
      <div className="text-center">
        <div className="text-5xl mb-4">⚠️</div>
        <p className="text-white font-semibold">{msg}</p>
      </div>
    </div>
  );
}

function SuccessScreen({
  nombre,
  resumen,
  onBack,
  clienteId,
}: {
  nombre: string;
  resumen: { items: CartItem[]; total: number } | null;
  onBack: () => void;
  clienteId: string;
}) {
  return (
    <div className="min-h-dvh bg-carbon-900 flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="text-6xl mb-4 animate-bounce">🎉</div>
          <h2 className="font-display text-2xl font-bold text-white mb-1">¡Pedido enviado!</h2>
          <p className="text-carbon-500 text-sm">Gracias, <span className="text-oro-400 font-semibold">{nombre}</span></p>
        </div>

        {resumen && resumen.items.length > 0 && (
          <div className="card mb-4 space-y-2">
            <p className="text-xs font-mono text-carbon-600 uppercase tracking-widest mb-3">Resumen del pedido</p>
            {resumen.items.map((item) => {
              const precio = getItemPrecio(item);
              return (
                <div key={item.producto.id} className="flex items-center justify-between text-sm">
                  <span className="text-carbon-400 flex-1 min-w-0 truncate">
                    {item.producto.nombre} × {item.cantidad}
                  </span>
                  <span className="text-white font-semibold ml-2 flex-shrink-0">
                    {formatCurrency(precio * item.cantidad)}
                  </span>
                </div>
              );
            })}
            <div className="border-t border-carbon-700 pt-2 mt-2 flex items-center justify-between">
              <span className="text-carbon-400 text-sm font-semibold">Total pagado</span>
              <span className="text-oro-400 font-display font-black text-xl">{formatCurrency(resumen.total)}</span>
            </div>
          </div>
        )}

        <div className="card mb-6 text-center">
          <p className="text-carbon-400 text-sm">💵 Prepara tu pago en efectivo al recibir tu pedido</p>
        </div>

        <button onClick={onBack} className="btn-oro w-full mb-3">Ver catálogo</button>
        <a
          href={`/mis-pedidos?client_id=${clienteId}`}
          className="btn-ghost w-full flex items-center justify-center gap-2"
        >
          <ClipboardList size={16} />
          Ver estado del pedido
        </a>
      </div>
    </div>
  );
}
