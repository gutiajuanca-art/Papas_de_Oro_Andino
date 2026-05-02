import { useEffect, useState } from 'react';
import { Plus, MapPin, QrCode, Navigation, Pencil, Trash2, Loader2, X, Check, Target, ChevronLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { QRCodeSVG } from 'qrcode.react';
import {
  getClientes, createCliente, updateCliente, deleteCliente,
  getDeudaCliente, getHistorialPagos,
  Cliente, DeudaCliente, PagoCliente,
} from '../../lib/api';
import { formatCurrency, formatDate } from '../../lib/helpers';

export default function AdminClientes() {
  const [clientes, setClientes]   = useState<Cliente[]>([]);
  const [loading, setLoading]     = useState(true);
  const [modal, setModal]         = useState<'crear' | 'editar' | 'qr' | null>(null);
  const [selected, setSelected]   = useState<Cliente | null>(null);
  const [page, setPage]           = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [deudas, setDeudas]               = useState<Record<string, number>>({});
  const [detalleCliente, setDetalleCliente] = useState<{
    cliente: Cliente;
    deuda: DeudaCliente | null;
    historial: PagoCliente[];
  } | null>(null);
  const [loadingDetalle, setLoadingDetalle] = useState(false);

  const cargar = async (p = 1) => {
    try {
      const res = await getClientes(p, 20);
      const raw = res.data as any;
      setClientes(Array.isArray(raw) ? raw : (raw?.data ?? []));
      setTotalPages(raw?.totalPages ?? 1);
    } catch { toast.error('Error cargando clientes'); }
    finally { setLoading(false); }
  };

  useEffect(() => { cargar(page); }, [page]);
  useEffect(() => { setPage(1); }, []);

  const abrirDetalle = async (c: Cliente) => {
    setDetalleCliente({ cliente: c, deuda: null, historial: [] });
    setLoadingDetalle(true);
    try {
      const [deudaRes, historialRes] = await Promise.all([
        getDeudaCliente(c.id),
        getHistorialPagos(c.id),
      ]);
      setDetalleCliente({ cliente: c, deuda: deudaRes.data, historial: historialRes.data });
      if (deudaRes.data.total_deuda > 0) {
        setDeudas((prev) => ({ ...prev, [c.id]: deudaRes.data.total_deuda }));
      }
    } catch {
      toast.error('Error cargando información de deuda');
    } finally {
      setLoadingDetalle(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Desactivar este cliente?')) return;
    try {
      await deleteCliente(id);
      setClientes((prev) => prev.filter((c) => c.id !== id));
      toast.success('Cliente desactivado');
    } catch { toast.error('Error al desactivar'); }
  };

  return (
    <div className="px-4 pt-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display font-bold text-white text-xl">Clientes</h2>
        <button
          onClick={() => { setSelected(null); setModal('crear'); }}
          className="btn-oro flex items-center gap-1.5 text-sm px-3 py-2"
        >
          <Plus size={16} /> Nuevo
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 size={24} className="animate-spin text-oro-500" /></div>
      ) : (
        <>
        <div className="space-y-3 pb-2">
          {(clientes ?? []).map((c) => (
            <div
              key={c.id}
              className="card cursor-pointer active:scale-[0.99] transition-transform"
              onClick={() => abrirDetalle(c)}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-white">{c.nombre}</p>
                  <p className="text-xs text-carbon-600 flex items-center gap-1 mt-0.5">
                    <MapPin size={11} /> {c.direccion}
                  </p>
                  {c.telefono && (
                    <p className="text-xs text-carbon-600 mt-0.5">📞 {c.telefono}</p>
                  )}
                  <div className="flex items-center gap-2 flex-wrap mt-2">
                    <span className="badge bg-oro-500/10 text-oro-400">
                      Margen {Math.round(c.margen * 100)}%
                    </span>
                    {c.lat && (
                      <span className="badge bg-green-500/10 text-green-400">
                        📍 GPS
                      </span>
                    )}
                    {(deudas[c.id] ?? 0) > 0 && (
                      <span className="badge bg-red-500/15 text-red-400 border border-red-500/20">
                        Debe {formatCurrency(deudas[c.id])}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex gap-1.5 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    onClick={() => { setSelected(c); setModal('qr'); }}
                    className="w-9 h-9 bg-carbon-700 rounded-xl flex items-center justify-center active:scale-90 transition-transform"
                    title="Ver QR"
                  >
                    <QrCode size={16} className="text-oro-400" />
                  </button>
                  {c.lat && c.lng && (
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&origin=-13.457961,-72.150176&destination=${c.lat},${c.lng}&travelmode=driving`}
                      target="_blank" rel="noopener noreferrer"
                      className="w-9 h-9 bg-carbon-700 rounded-xl flex items-center justify-center active:scale-90 transition-transform"
                      title="Cómo llegar"
                    >
                      <Navigation size={16} className="text-blue-400" />
                    </a>
                  )}
                  <button
                    onClick={() => { setSelected(c); setModal('editar'); }}
                    className="w-9 h-9 bg-carbon-700 rounded-xl flex items-center justify-center active:scale-90 transition-transform"
                  >
                    <Pencil size={15} className="text-white" />
                  </button>
                  <button
                    onClick={() => handleDelete(c.id)}
                    className="w-9 h-9 bg-red-500/10 rounded-xl flex items-center justify-center active:scale-90 transition-transform"
                  >
                    <Trash2 size={15} className="text-red-400" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between py-4 pb-8">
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

      {/* Modal Crear/Editar */}
      {(modal === 'crear' || modal === 'editar') && (
        <ClienteModal
          cliente={modal === 'editar' ? selected : null}
          onClose={() => setModal(null)}
          onSave={async (data) => {
            try {
              if (modal === 'crear') {
                const res = await createCliente(data);
                setClientes((prev) => [res.data, ...prev]);
                toast.success('Cliente creado');
              } else if (selected) {
                const res = await updateCliente(selected.id, data);
                setClientes((prev) => prev.map((c) => c.id === selected.id ? res.data : c));
                toast.success('Cliente actualizado');
              }
              setModal(null);
            } catch (e: any) {
              toast.error(e.response?.data?.message || 'Error al guardar');
            }
          }}
        />
      )}

      {/* Modal QR */}
      {modal === 'qr' && selected && (
        <QRModal cliente={selected} onClose={() => setModal(null)} />
      )}

      {/* Modal Detalle Cliente */}
      {detalleCliente && (
        <DetalleClienteModal
          data={detalleCliente}
          loading={loadingDetalle}
          onClose={() => setDetalleCliente(null)}
          onEditClick={() => {
            setSelected(detalleCliente.cliente);
            setModal('editar');
            setDetalleCliente(null);
          }}
        />
      )}
    </div>
  );
}

// ── Modal detalle cliente con deuda ───────────────────────────
function DetalleClienteModal({
  data,
  loading,
  onClose,
  onEditClick,
}: {
  data: { cliente: Cliente; deuda: DeudaCliente | null; historial: PagoCliente[] };
  loading: boolean;
  onClose: () => void;
  onEditClick: () => void;
}) {
  const { cliente, deuda, historial } = data;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-carbon-800 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-carbon-700 max-h-[90dvh] overflow-y-auto">
        <div className="sticky top-0 bg-carbon-800 px-5 pt-5 pb-4 border-b border-carbon-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="text-carbon-600">
              <ChevronLeft size={20} />
            </button>
            <h3 className="font-display font-bold text-white text-lg truncate">{cliente.nombre}</h3>
          </div>
          <button onClick={onClose} className="text-carbon-600"><X size={20} /></button>
        </div>

        <div className="px-5 py-4 space-y-4">
          {/* Info básica */}
          <div className="space-y-1">
            <p className="text-xs text-carbon-600 flex items-center gap-1"><MapPin size={11} /> {cliente.direccion}</p>
            {cliente.telefono && <p className="text-xs text-carbon-600">📞 {cliente.telefono}</p>}
          </div>

          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 size={24} className="animate-spin text-oro-500" />
            </div>
          ) : (
            <>
              {/* Resumen deuda */}
              {deuda && deuda.total_deuda > 0 ? (
                <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3">
                  <p className="text-xs text-red-400/70 font-semibold uppercase tracking-wider mb-1">Deuda total pendiente</p>
                  <p className="text-red-400 font-display font-black text-3xl">{formatCurrency(deuda.total_deuda)}</p>
                  <p className="text-xs text-red-400/60 mt-1">{deuda.cantidad_deudas} pedido{deuda.cantidad_deudas !== 1 ? 's' : ''} con saldo</p>
                </div>
              ) : (
                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-3 flex items-center gap-3">
                  <span className="text-2xl">✅</span>
                  <div>
                    <p className="text-emerald-400 font-semibold text-sm">Sin deuda pendiente</p>
                    <p className="text-xs text-emerald-400/60">Todos los pedidos están saldados</p>
                  </div>
                </div>
              )}

              {/* Pedidos con deuda */}
              {deuda && deuda.pedidos.length > 0 && (
                <div>
                  <p className="text-xs font-mono text-carbon-600 uppercase tracking-wider mb-2">Pedidos con saldo</p>
                  <div className="space-y-2">
                    {deuda.pedidos.map((p) => (
                      <div key={p.id} className="bg-carbon-700/50 rounded-xl px-3 py-2.5 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-mono text-carbon-600">#{p.id.slice(0, 8).toUpperCase()}</p>
                          <p className="text-xs text-carbon-400 mt-0.5">{formatDate(p.createdAt)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-red-400 font-bold text-sm">{formatCurrency(p.deuda)}</p>
                          <p className="text-xs text-carbon-600">de {formatCurrency(p.total)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Historial de pagos */}
              {historial.length > 0 && (
                <div>
                  <p className="text-xs font-mono text-carbon-600 uppercase tracking-wider mb-2">Historial de pagos</p>
                  <div className="space-y-2">
                    {historial.map((pago) => (
                      <div key={pago.id} className="bg-carbon-700/50 rounded-xl px-3 py-2.5 flex items-center justify-between">
                        <div>
                          <p className="text-xs text-carbon-400">{pago.concepto || 'Pago registrado'}</p>
                          {pago.pedido && (
                            <p className="text-xs font-mono text-carbon-600 mt-0.5">
                              Pedido #{pago.pedido.id.slice(0, 8).toUpperCase()}
                            </p>
                          )}
                          <p className="text-xs text-carbon-600 mt-0.5">{formatDate(pago.createdAt)}</p>
                        </div>
                        <p className="text-emerald-400 font-bold text-sm">{formatCurrency(pago.monto)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {historial.length === 0 && (!deuda || deuda.total_deuda === 0) && (
                <p className="text-xs text-carbon-600 text-center py-2">Sin historial de pagos</p>
              )}
            </>
          )}
        </div>

        <div className="px-5 pb-6 flex gap-3">
          <button onClick={onClose} className="btn-ghost flex-1">Cerrar</button>
          <button onClick={onEditClick} className="btn-oro flex-1 flex items-center justify-center gap-2">
            <Pencil size={15} /> Editar
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Modal formulario cliente ───────────────────────────────────
function ClienteModal({
  cliente,
  onClose,
  onSave,
}: {
  cliente: Cliente | null;
  onClose: () => void;
  onSave: (data: Partial<Cliente>) => Promise<void>;
}) {
  const [form, setForm] = useState({
    nombre:   cliente?.nombre    || '',
    direccion: cliente?.direccion || '',
    telefono: cliente?.telefono  || '',
    margen:   cliente?.margen    ?? 0.25,
    lat:      cliente?.lat       || undefined as number | undefined,
    lng:      cliente?.lng       || undefined as number | undefined,
    accuracy: cliente?.accuracy  || undefined as number | undefined,
    notas:    cliente?.notas     || '',
    dni:      (cliente as any)?.dni || '',
  });
  const [gettingGPS, setGettingGPS] = useState(false);
  const [saving, setSaving]         = useState(false);

  const f = (k: string) => (e: any) => setForm({ ...form, [k]: e.target.value });

  const getLocation = () => {
    if (!navigator.geolocation) { toast.error('Geolocalización no disponible'); return; }
    setGettingGPS(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          lat:      pos.coords.latitude,
          lng:      pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        }));
        toast.success(`📍 Ubicación obtenida (±${Math.round(pos.coords.accuracy)}m)`);
        setGettingGPS(false);
      },
      () => { toast.error('No se pudo obtener ubicación'); setGettingGPS(false); },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  };

  const handleCoordsManual = (value: string) => {
    const parts = value.split(',').map((s) => s.trim());
    if (parts.length === 2) {
      const lat = parseFloat(parts[0]);
      const lng = parseFloat(parts[1]);
      if (!isNaN(lat) && !isNaN(lng)) {
        setForm((prev) => ({ ...prev, lat, lng, accuracy: 0 }));
        toast.success('📍 Coordenadas aplicadas');
      }
    }
  };

  const handleSave = async () => {
    if (!form.nombre || !form.direccion) { toast.error('Nombre y dirección son requeridos'); return; }
    setSaving(true);
    await onSave({
      ...form,
      margen:   Number(form.margen),
      lat:      form.lat      != null ? Number(form.lat)      : undefined,
      lng:      form.lng      != null ? Number(form.lng)      : undefined,
      accuracy: form.accuracy != null ? Number(form.accuracy) : undefined,
    });
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-carbon-800 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-carbon-700 max-h-[90dvh] overflow-y-auto">
        <div className="sticky top-0 bg-carbon-800 px-5 pt-5 pb-4 border-b border-carbon-700 flex items-center justify-between">
          <h3 className="font-display font-bold text-white text-lg">
            {cliente ? 'Editar cliente' : 'Nuevo cliente'}
          </h3>
          <button onClick={onClose} className="text-carbon-600"><X size={20} /></button>
        </div>

        <div className="px-5 py-4 space-y-3">
          <Field label="Nombre *" value={form.nombre} onChange={f('nombre')} placeholder="Kiosco San Juan" />
          <Field label="Dirección *" value={form.direccion} onChange={f('direccion')} placeholder="Jr. Los Andes 123" />
          <Field label="Teléfono" value={form.telefono} onChange={f('telefono')} placeholder="987654321" type="tel" />

          <div>
            <label className="text-xs font-mono text-carbon-600 uppercase tracking-wider block mb-1.5">
              Margen de ganancia
            </label>
            <div className="flex items-center gap-3">
              <input
                type="range" min="0" max="1" step="0.05"
                value={form.margen}
                onChange={(e) => setForm({ ...form, margen: Number(e.target.value) })}
                className="flex-1 accent-oro-500"
              />
              <span className="text-oro-400 font-bold font-mono w-12 text-right">
                {Math.round(Number(form.margen) * 100)}%
              </span>
            </div>
          </div>

          {/* Geolocalización */}
          <div>
            <label className="text-xs font-mono text-carbon-600 uppercase tracking-wider block mb-1.5">
              Ubicación GPS
            </label>
            <button
              onClick={getLocation}
              disabled={gettingGPS}
              className="w-full flex items-center justify-center gap-2 bg-blue-500/10 border border-blue-500/30 text-blue-400 px-4 py-3 rounded-xl text-sm font-medium active:scale-95 transition-transform disabled:opacity-50"
            >
              {gettingGPS ? <Loader2 size={16} className="animate-spin" /> : <Target size={16} />}
              {gettingGPS ? 'Obteniendo ubicación...' : 'Obtener ubicación actual'}
            </button>

            <p className="text-xs text-carbon-600 text-center my-2">— o pega desde Google Maps —</p>

            <input
              type="text"
              placeholder="-13.465314, -72.144247"
              className="input text-sm"
              onChange={(e) => handleCoordsManual(e.target.value)}
            />

            {form.lat != null && form.lng != null && (
              <p className="text-xs text-green-400 mt-1.5 flex items-center gap-1">
                <Check size={12} /> {form.lat.toFixed(6)}, {form.lng?.toFixed(6)}
                {form.accuracy != null && form.accuracy > 0 && ` (±${Math.round(form.accuracy)}m)`}
              </p>
            )}
          </div>

          <div>
            <label className="text-xs font-mono text-carbon-600 uppercase tracking-wider block mb-1.5">
              DNI del cliente (contraseña de acceso)
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={8}
              value={form.dni}
              onChange={(e) => setForm({ ...form, dni: e.target.value.slice(0, 8) })}
              placeholder="12345678"
              className="input font-mono tracking-widest"
            />
          </div>

          <Field label="Notas internas" value={form.notas} onChange={f('notas')} placeholder="Entregar antes del recreo..." />
        </div>

        <div className="px-5 pb-6 flex gap-3">
          <button onClick={onClose} className="btn-ghost flex-1">Cancelar</button>
          <button onClick={handleSave} disabled={saving} className="btn-oro flex-1 flex items-center justify-center gap-2">
            {saving && <Loader2 size={15} className="animate-spin" />}
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, placeholder, type = 'text' }: any) {
  return (
    <div>
      <label className="text-xs font-mono text-carbon-600 uppercase tracking-wider block mb-1.5">{label}</label>
      <input type={type} value={value} onChange={onChange} placeholder={placeholder} className="input" />
    </div>
  );
}

// ── Modal QR ──────────────────────────────────────────────────
function QRModal({ cliente, onClose }: { cliente: Cliente; onClose: () => void }) {
  const baseUrl = import.meta.env.VITE_BASE_URL || window.location.origin;
  const qrUrl   = `${baseUrl}/order?client_id=${cliente.id}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-6">
      <div className="bg-carbon-800 border border-carbon-700 rounded-2xl p-6 max-w-xs w-full text-center">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-bold text-white">QR — {cliente.nombre}</h3>
          <button onClick={onClose} className="text-carbon-600"><X size={20} /></button>
        </div>

        <div className="bg-white p-4 rounded-xl inline-block mb-4">
          <QRCodeSVG value={qrUrl} size={200} id={`qr-svg-${cliente.id}`} />
        </div>

        <p className="text-xs font-mono text-carbon-600 break-all mb-4">{qrUrl}</p>

        <div className="flex gap-3">
          <a
            href={`${qrUrl}&admin_preview=true`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost flex-1 text-sm text-center"
          >
            Ir a la página
          </a>
          <button
            onClick={() => {
              const svgHtml = document.getElementById(`qr-svg-${cliente.id}`)?.outerHTML || '';
              const printWindow = window.open('', '_blank');
              printWindow?.document.write(`
                <html>
                  <head>
                    <title>QR - ${cliente.nombre}</title>
                    <style>
                      body {
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        justify-content: center;
                        min-height: 100vh;
                        margin: 0;
                        font-family: sans-serif;
                        background: white;
                      }
                      h2 { margin-bottom: 8px; font-size: 20px; }
                      p { color: #666; font-size: 13px; margin: 4px 0; }
                      svg { margin: 16px 0; }
                    </style>
                  </head>
                  <body>
                    <h2>${cliente.nombre}</h2>
                    <p>${cliente.direccion}</p>
                    ${svgHtml}
                    <p style="margin-top:12px; font-size:11px; color:#999">${qrUrl}</p>
                  </body>
                </html>
              `);
              printWindow?.document.close();
              printWindow?.print();
            }}
            className="btn-oro flex-1 text-sm"
          >
            Imprimir QR
          </button>
        </div>
      </div>
    </div>
  );
}
