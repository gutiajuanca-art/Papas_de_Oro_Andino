import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Loader2, X, Tag, ToggleLeft, ToggleRight } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  getCategorias, createCategoria, updateCategoria, deleteCategoria, Categoria,
} from '../../lib/api';

export default function AdminCategorias() {
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [loading, setLoading]       = useState(true);
  const [modal, setModal]           = useState<'crear' | 'editar' | null>(null);
  const [selected, setSelected]     = useState<Categoria | null>(null);

  const cargar = async () => {
    try {
      const res = await getCategorias();
      setCategorias(res.data);
    } catch { toast.error('Error cargando categorías'); }
    finally { setLoading(false); }
  };

  useEffect(() => { cargar(); }, []);

  const handleToggle = async (cat: Categoria) => {
    try {
      const res = await updateCategoria(cat.id, { activa: !cat.activa });
      setCategorias((prev) => prev.map((c) => c.id === cat.id ? res.data : c));
    } catch { toast.error('Error al actualizar'); }
  };

  const handleDelete = async (cat: Categoria) => {
    if (!confirm(`¿Eliminar categoría "${cat.nombre}"?`)) return;
    try {
      await deleteCategoria(cat.id);
      setCategorias((prev) => prev.filter((c) => c.id !== cat.id));
      toast.success('Categoría eliminada');
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'No se pudo eliminar');
    }
  };

  return (
    <div className="px-4 pt-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display font-bold text-white text-xl">Categorías</h2>
        <button
          onClick={() => { setSelected(null); setModal('crear'); }}
          className="btn-oro flex items-center gap-1.5 text-sm px-3 py-2"
        >
          <Plus size={16} /> Nueva
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 size={24} className="animate-spin text-oro-500" />
        </div>
      ) : categorias.length === 0 ? (
        <div className="text-center py-20">
          <Tag size={40} className="text-carbon-700 mx-auto mb-3" />
          <p className="text-carbon-600">No hay categorías. ¡Crea la primera!</p>
        </div>
      ) : (
        <div className="space-y-2 pb-8">
          {categorias.map((cat) => (
            <div
              key={cat.id}
              className={`card flex items-center gap-3 ${!cat.activa ? 'opacity-60' : ''}`}
            >
              <div className="w-10 h-10 bg-carbon-700 rounded-xl flex items-center justify-center text-xl flex-shrink-0">
                🏷️
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-white text-sm truncate">{cat.nombre}</p>
                <div className="flex items-center gap-3 mt-0.5">
                  {cat.descripcion && (
                    <span className="text-carbon-600 text-xs truncate">{cat.descripcion}</span>
                  )}
                  <span className={`text-xs font-mono ${cat.activa ? 'text-green-400' : 'text-carbon-600'}`}>
                    {cat.activa ? 'Activa' : 'Inactiva'}
                  </span>
                  <span className="text-carbon-700 text-xs font-mono">orden: {cat.orden}</span>
                </div>
              </div>
              <div className="flex gap-1.5 flex-shrink-0">
                <button
                  onClick={() => handleToggle(cat)}
                  className="w-9 h-9 bg-carbon-700 rounded-xl flex items-center justify-center active:scale-90 transition-transform"
                  title={cat.activa ? 'Desactivar' : 'Activar'}
                >
                  {cat.activa
                    ? <ToggleRight size={18} className="text-green-400" />
                    : <ToggleLeft size={18} className="text-carbon-500" />
                  }
                </button>
                <button
                  onClick={() => { setSelected(cat); setModal('editar'); }}
                  className="w-9 h-9 bg-carbon-700 rounded-xl flex items-center justify-center active:scale-90 transition-transform"
                >
                  <Pencil size={15} className="text-white" />
                </button>
                <button
                  onClick={() => handleDelete(cat)}
                  className="w-9 h-9 bg-red-500/10 rounded-xl flex items-center justify-center active:scale-90 transition-transform"
                >
                  <Trash2 size={15} className="text-red-400" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {(modal === 'crear' || modal === 'editar') && (
        <CategoriaModal
          categoria={modal === 'editar' ? selected : null}
          onClose={() => setModal(null)}
          onSave={async (data) => {
            try {
              if (modal === 'crear') {
                const res = await createCategoria(data);
                setCategorias((prev) => [...prev, res.data]);
                toast.success('Categoría creada');
              } else if (selected) {
                const res = await updateCategoria(selected.id, data);
                setCategorias((prev) => prev.map((c) => c.id === selected.id ? res.data : c));
                toast.success('Categoría actualizada');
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

function CategoriaModal({
  categoria,
  onClose,
  onSave,
}: {
  categoria: Categoria | null;
  onClose: () => void;
  onSave: (data: Partial<Categoria>) => Promise<void>;
}) {
  const [form, setForm] = useState({
    nombre:      categoria?.nombre      || '',
    descripcion: categoria?.descripcion || '',
    orden:       categoria?.orden       ?? 0,
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!form.nombre.trim()) {
      toast.error('El nombre es requerido');
      return;
    }
    setSaving(true);
    await onSave({ ...form, orden: Number(form.orden) });
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center">
      <div className="bg-carbon-800 w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-carbon-700">
        <div className="sticky top-0 bg-carbon-800 px-5 pt-5 pb-4 border-b border-carbon-700 flex items-center justify-between">
          <h3 className="font-display font-bold text-white text-lg">
            {categoria ? 'Editar categoría' : 'Nueva categoría'}
          </h3>
          <button onClick={onClose} className="text-carbon-600"><X size={20} /></button>
        </div>

        <div className="px-5 py-4 space-y-3">
          <div>
            <label className="text-xs font-mono text-carbon-600 uppercase tracking-wider block mb-1.5">
              Nombre *
            </label>
            <input
              type="text"
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              placeholder="Ej: Papas, Chifles, Bebidas..."
              className="input"
              autoFocus
            />
          </div>
          <div>
            <label className="text-xs font-mono text-carbon-600 uppercase tracking-wider block mb-1.5">
              Descripción
            </label>
            <input
              type="text"
              value={form.descripcion}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
              placeholder="Descripción opcional"
              className="input"
            />
          </div>
          <div>
            <label className="text-xs font-mono text-carbon-600 uppercase tracking-wider block mb-1.5">
              Orden (menor = primero)
            </label>
            <input
              type="number"
              min="0"
              value={form.orden}
              onChange={(e) => setForm({ ...form, orden: parseInt(e.target.value) || 0 })}
              className="input"
            />
          </div>
        </div>

        <div className="px-5 pb-6 flex gap-3">
          <button onClick={onClose} className="btn-ghost flex-1">Cancelar</button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="btn-oro flex-1 flex items-center justify-center gap-2"
          >
            {saving && <Loader2 size={15} className="animate-spin" />}
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </div>
    </div>
  );
}
