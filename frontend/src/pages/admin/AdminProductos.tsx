import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Loader2, X, Package, Upload, Flame } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getProductos, createProducto, updateProducto, deleteProducto, permanentDeleteProducto,
  uploadImagen, Producto, getCategorias, Categoria,
} from '../../lib/api';
import { formatCurrency } from '../../lib/helpers';

export default function AdminProductos() {
  const [productos, setProductos]   = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [filtroCategoria, setFiltroCategoria] = useState<string>('');
  const [loading, setLoading]       = useState(true);
  const [modal, setModal]           = useState<'crear' | 'editar' | null>(null);
  const [selected, setSelected]     = useState<Producto | null>(null);

  const cargar = async () => {
    try {
      const [pRes, cRes] = await Promise.all([getProductos(), getCategorias()]);
      setProductos(pRes.data);
      setCategorias(cRes.data);
    } catch { toast.error('Error cargando productos'); }
    finally { setLoading(false); }
  };

  useEffect(() => { cargar(); }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('¿Desactivar este producto?')) return;
    try {
      await deleteProducto(id);
      setProductos((prev) => prev.filter((p) => p.id !== id));
      toast.success('Producto desactivado');
    } catch { toast.error('Error al desactivar'); }
  };

  const handlePermanentDelete = async (id: string) => {
    if (!confirm('¿Eliminar este producto permanentemente? Esta acción no se puede deshacer.')) return;
    try {
      await permanentDeleteProducto(id);
      setProductos((prev) => prev.filter((p) => p.id !== id));
      toast.success('Producto eliminado permanentemente');
    } catch (e: any) {
      if (e.response?.data?.message === 'TIENE_PEDIDOS') {
        toast.error('No se puede eliminar, tiene pedidos registrados. Puedes mantenerlo oculto.');
      } else {
        toast.error('Error al eliminar');
      }
    }
  };

  // Agrupar por categoría (solo las que tienen productos visibles)
  const cats = [...new Set(productos.map((p) => p.categoria || 'Otros'))];
  const productosFiltrados = filtroCategoria
    ? productos.filter((p) => (p.categoria || 'Otros') === filtroCategoria)
    : productos;
  const gruposCategorias = filtroCategoria ? [filtroCategoria] : cats;

  return (
    <div className="px-4 pt-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display font-bold text-white text-xl">Productos</h2>
        <button
          onClick={() => { setSelected(null); setModal('crear'); }}
          className="btn-oro flex items-center gap-1.5 text-sm px-3 py-2"
        >
          <Plus size={16} /> Nuevo
        </button>
      </div>

      {/* Filtro por categoría */}
      {cats.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-2 mb-4 scrollbar-hide">
          <button
            onClick={() => setFiltroCategoria('')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all flex-shrink-0 ${
              !filtroCategoria ? 'bg-oro-500 text-carbon-900' : 'bg-carbon-700 text-carbon-400'
            }`}
          >
            Todos
          </button>
          {cats.map((cat) => (
            <button
              key={cat}
              onClick={() => setFiltroCategoria(cat === filtroCategoria ? '' : cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all flex-shrink-0 ${
                filtroCategoria === cat ? 'bg-oro-500 text-carbon-900' : 'bg-carbon-700 text-carbon-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 size={24} className="animate-spin text-oro-500" />
        </div>
      ) : (
        <div className="space-y-6 pb-8">
          {gruposCategorias.map((cat) => (
            <section key={cat}>
              <h3 className="text-xs font-mono text-carbon-600 uppercase tracking-widest mb-2">{cat}</h3>
              <div className="space-y-2">
                {productosFiltrados
                  .filter((p) => (p.categoria || 'Otros') === cat)
                  .map((p) => (
                    <div
                      key={p.id}
                      className={`card flex items-center gap-3 ${!p.activo ? 'opacity-50' : ''}`}
                    >
                      <div className="w-10 h-10 bg-carbon-700 rounded-xl flex items-center justify-center text-xl flex-shrink-0">
                        {p.categoria === 'Papas' ? '🥔' : p.categoria === 'Chifles' ? '🌿' : '🍟'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-white text-sm truncate">{p.nombre}</p>
                        <div className="flex items-center gap-3 mt-0.5">
                          <span className="text-oro-400 text-sm font-bold">{formatCurrency(p.precio_base)}</span>
                          <span className={`text-xs font-mono ${p.stock > 10 ? 'text-green-400' : p.stock > 0 ? 'text-yellow-400' : 'text-red-400'}`}>
                            Stock: {p.stock}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-1.5 flex-shrink-0">
                        <button
                          onClick={() => { setSelected(p); setModal('editar'); }}
                          className="w-9 h-9 bg-carbon-700 rounded-xl flex items-center justify-center active:scale-90 transition-transform"
                        >
                          <Pencil size={15} className="text-white" />
                        </button>
                        <button
                          onClick={() => handleDelete(p.id)}
                          className="w-9 h-9 bg-red-500/10 rounded-xl flex items-center justify-center active:scale-90 transition-transform"
                        >
                          <Trash2 size={15} className="text-red-400" />
                        </button>
                        {!p.activo && (
                          <button
                            onClick={() => handlePermanentDelete(p.id)}
                            className="w-9 h-9 bg-red-900/40 rounded-xl flex items-center justify-center active:scale-90 transition-transform"
                            title="Eliminar permanentemente"
                          >
                            <Flame size={15} className="text-red-500" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </section>
          ))}

          {productos.length === 0 && (
            <div className="text-center py-20">
              <Package size={40} className="text-carbon-700 mx-auto mb-3" />
              <p className="text-carbon-600">No hay productos. ¡Crea el primero!</p>
            </div>
          )}
        </div>
      )}

      {(modal === 'crear' || modal === 'editar') && (
        <ProductoModal
          producto={modal === 'editar' ? selected : null}
          categorias={categorias.filter((c) => c.activa)}
          onClose={() => setModal(null)}
          onSave={async (data) => {
            try {
              if (modal === 'crear') {
                const res = await createProducto(data);
                setProductos((prev) => [...prev, res.data]);
                toast.success('Producto creado');
              } else if (selected) {
                const res = await updateProducto(selected.id, data);
                setProductos((prev) => prev.map((p) => p.id === selected.id ? res.data : p));
                toast.success('Producto actualizado');
              }
              setModal(null);
            } catch (e: any) {
              toast.error(e.response?.data?.message || 'Error al guardar');
            }
          }}
        />
      )}
    </div>
  );
}

function ProductoModal({
  producto,
  categorias,
  onClose,
  onSave,
}: {
  producto: Producto | null;
  categorias: Categoria[];
  onClose: () => void;
  onSave: (data: Partial<Producto>) => Promise<void>;
}) {
  const [form, setForm] = useState({
    nombre:                  producto?.nombre                  || '',
    descripcion:             producto?.descripcion             || '',
    precio_base:             producto?.precio_base             || 0,
    precio_mayorista_base:   producto?.precio_mayorista_base   || '',
    min_cantidad_mayorista:  producto?.min_cantidad_mayorista  || '',
    stock:                   producto?.stock                   || 0,
    categoria:               producto?.categoria               || 'Papas',
    imagen_url:              producto?.imagen_url              || '',
  });
  const [saving, setSaving]           = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const url = await uploadImagen(file);
      setForm((prev) => ({ ...prev, imagen_url: url }));
      toast.success('Imagen subida');
    } catch {
      toast.error('Error al subir imagen');
    } finally {
      setUploadingImg(false);
    }
  };

  const f = (k: string) => (e: any) => setForm({ ...form, [k]: e.target.value });

  // Se recibe via prop; fallback al hardcoded si no hay categorías cargadas

  const handleSave = async () => {
    if (!form.nombre || form.precio_base <= 0) {
      toast.error('Nombre y precio son requeridos');
      return;
    }
    setSaving(true);
    await onSave({
      ...form,
      precio_base: Number(form.precio_base),
      stock: Number(form.stock),
      precio_mayorista_base: form.precio_mayorista_base !== '' ? Number(form.precio_mayorista_base) : null,
      min_cantidad_mayorista: form.min_cantidad_mayorista !== '' ? Number(form.min_cantidad_mayorista) : null,
    });
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center">
      <div className="bg-carbon-800 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-carbon-700 max-h-[90dvh] overflow-y-auto">
        <div className="sticky top-0 bg-carbon-800 px-5 pt-5 pb-4 border-b border-carbon-700 flex items-center justify-between">
          <h3 className="font-display font-bold text-white text-lg">
            {producto ? 'Editar producto' : 'Nuevo producto'}
          </h3>
          <button onClick={onClose} className="text-carbon-600"><X size={20} /></button>
        </div>

        <div className="px-5 py-4 space-y-3">
          <Field label="Nombre *" value={form.nombre} onChange={f('nombre')} placeholder="Papas Fritas Clásicas 50g" />
          <Field label="Descripción" value={form.descripcion} onChange={f('descripcion')} placeholder="Crujientes y saladas" />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-mono text-carbon-600 uppercase tracking-wider block mb-1.5">
                Precio base (S/)
              </label>
              <input
                type="number" step="0.10" min="0"
                value={form.precio_base} onChange={f('precio_base')}
                className="input"
              />
            </div>
            <div>
              <label className="text-xs font-mono text-carbon-600 uppercase tracking-wider block mb-1.5">
                Stock
              </label>
              <input
                type="number" min="0"
                value={form.stock} onChange={f('stock')}
                className="input"
              />
            </div>
          </div>

          <div className="border border-carbon-700 rounded-xl p-3 space-y-3">
            <p className="text-xs font-mono text-green-400 uppercase tracking-wider">🏷️ Precio mayorista (opcional)</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-mono text-carbon-600 uppercase tracking-wider block mb-1.5">
                  Precio mayorista (S/)
                </label>
                <input
                  type="number" step="0.10" min="0"
                  value={form.precio_mayorista_base}
                  onChange={f('precio_mayorista_base')}
                  placeholder="0.00"
                  className="input"
                />
              </div>
              <div>
                <label className="text-xs font-mono text-carbon-600 uppercase tracking-wider block mb-1.5">
                  Desde (unidades)
                </label>
                <input
                  type="number" min="1"
                  value={form.min_cantidad_mayorista}
                  onChange={f('min_cantidad_mayorista')}
                  placeholder="10"
                  className="input"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs font-mono text-carbon-600 uppercase tracking-wider block mb-1.5">
              Categoría
            </label>
            {categorias.length > 0 ? (
              <select
                value={form.categoria}
                onChange={f('categoria')}
                className="input"
              >
                <option value="">Sin categoría</option>
                {categorias.map((c) => (
                  <option key={c.id} value={c.nombre}>{c.nombre}</option>
                ))}
              </select>
            ) : (
              <div className="flex flex-wrap gap-2">
                {['Papas', 'Chifles', 'Mix', 'Bebidas', 'Otros'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setForm({ ...form, categoria: cat })}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                      form.categoria === cat
                        ? 'bg-oro-500 text-carbon-900'
                        : 'bg-carbon-700 text-carbon-600'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="text-xs font-mono text-carbon-600 uppercase tracking-wider block mb-1.5">
              Imagen del producto
            </label>
            {form.imagen_url && (
              <img src={form.imagen_url} className="w-20 h-20 rounded-xl object-cover mb-2" alt="preview" />
            )}
            <label className="btn-ghost w-full text-sm flex items-center justify-center gap-2 cursor-pointer">
              {uploadingImg ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
              {uploadingImg ? 'Subiendo...' : 'Subir imagen'}
              <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploadingImg} />
            </label>
          </div>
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
