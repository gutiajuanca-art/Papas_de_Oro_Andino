import { useEffect, useState } from 'react';
import { Loader2, Upload, Save, Store, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { getTenantMe, updateTenantMe, uploadImagen, TenantConfig } from '../../lib/api';
import { aplicarTema, TEMAS, TemaKey } from '../../lib/themes';
import { useTenantStore } from '../../hooks/useTenantStore';

const TEMA_LABELS: Record<TemaKey, string> = {
  oro:   'Oro Andino',
  verde: 'Verde Selva',
  azul:  'Azul Cielo',
  rojo:  'Rojo Andino',
};

export default function AdminConfig() {
  const [config, setConfig]               = useState<TenantConfig | null>(null);
  const [loading, setLoading]             = useState(true);
  const [saving, setSaving]               = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const setTenantConfig                   = useTenantStore((s) => s.setConfig);

  const cargar = async () => {
    try {
      const res = await getTenantMe();
      setConfig(res.data);
    } catch {
      toast.error('Error cargando configuración');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !config) return;
    setUploadingLogo(true);
    try {
      const url = await uploadImagen(file);
      setConfig({ ...config, logo_url: url });
      toast.success('Logo subido — guarda para aplicar');
    } catch {
      toast.error('Error al subir logo');
    } finally {
      setUploadingLogo(false);
      // reset input para permitir volver a subir el mismo archivo
      e.target.value = '';
    }
  };

  const handleTema = (tema: TemaKey) => {
    if (!config) return;
    setConfig({ ...config, tema });
    aplicarTema(tema); // preview inmediato
  };

  const handleSave = async () => {
    if (!config) return;
    setSaving(true);
    try {
      const res = await updateTenantMe({
        nombre:   config.nombre,
        logo_url: config.logo_url,
        tema:     config.tema,
      });
      setConfig(res.data);
      setTenantConfig(res.data);   // actualiza header inmediatamente
      aplicarTema(res.data.tema);  // confirma tema guardado
      toast.success('Configuración guardada');
    } catch {
      toast.error('Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 size={24} className="animate-spin" style={{ color: 'var(--color-primary)' }} />
      </div>
    );
  }

  if (!config) return null;

  return (
    <div className="px-4 pt-4 pb-10 space-y-6 max-w-lg">
      <h2 className="font-display font-bold text-white text-xl">Configuración</h2>

      {/* ── Identidad ─────────────────────────────────── */}
      <div className="card space-y-4">
        <h3 className="text-xs font-mono text-carbon-600 uppercase tracking-widest">Identidad</h3>

        <div>
          <label className="text-xs font-mono text-carbon-600 uppercase tracking-wider block mb-1.5">
            Nombre del negocio
          </label>
          <input
            type="text"
            value={config.nombre}
            onChange={(e) => setConfig({ ...config, nombre: e.target.value })}
            className="input"
            placeholder="Papas de Oro Andino"
          />
        </div>

        <div>
          <label className="text-xs font-mono text-carbon-600 uppercase tracking-wider block mb-1.5">
            Dominio
          </label>
          <input
            type="text"
            value={config.dominio}
            disabled
            className="input opacity-40 cursor-not-allowed"
          />
          <p className="text-xs text-carbon-600 mt-1">El dominio no se puede cambiar</p>
        </div>

        <div>
          <label className="text-xs font-mono text-carbon-600 uppercase tracking-wider block mb-1.5">
            Plan
          </label>
          <span
            className="badge capitalize text-sm px-3 py-1"
            style={{ background: 'var(--color-primary)22', color: 'var(--color-primary)' }}
          >
            {config.plan}
          </span>
        </div>
      </div>

      {/* ── Logo ──────────────────────────────────────── */}
      <div className="card space-y-3">
        <h3 className="text-xs font-mono text-carbon-600 uppercase tracking-widest">Logo</h3>

        <div className="flex items-center gap-4">
          {config.logo_url ? (
            <>
              <img
                src={config.logo_url}
                alt="Logo"
                className="w-16 h-16 rounded-xl object-cover border border-carbon-700"
              />
              <button
                onClick={() => setConfig({ ...config, logo_url: undefined })}
                className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300"
              >
                <X size={13} /> Eliminar
              </button>
            </>
          ) : (
            <div className="w-16 h-16 rounded-xl bg-carbon-700 flex items-center justify-center">
              <Store size={28} className="text-carbon-600" />
            </div>
          )}
        </div>

        <label className="btn-ghost w-full text-sm flex items-center justify-center gap-2 cursor-pointer">
          {uploadingLogo
            ? <Loader2 size={15} className="animate-spin" />
            : <Upload size={15} />}
          {uploadingLogo ? 'Subiendo...' : 'Subir logo'}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleLogoUpload}
            disabled={uploadingLogo}
          />
        </label>
      </div>

      {/* ── Tema ──────────────────────────────────────── */}
      <div className="card space-y-3">
        <h3 className="text-xs font-mono text-carbon-600 uppercase tracking-widest">Tema de color</h3>
        <p className="text-xs text-carbon-600">Al hacer clic se aplica el preview al instante</p>

        <div className="grid grid-cols-2 gap-3">
          {(Object.keys(TEMAS) as TemaKey[]).map((key) => {
            const t = TEMAS[key];
            const isActive = config.tema === key;
            return (
              <button
                key={key}
                onClick={() => handleTema(key)}
                className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all ${
                  isActive
                    ? 'border-white/40 bg-carbon-700'
                    : 'border-carbon-700 bg-carbon-900 hover:bg-carbon-800'
                }`}
              >
                <div
                  className="w-8 h-8 rounded-lg flex-shrink-0 shadow-lg"
                  style={{ backgroundColor: t.primary }}
                />
                <div className="text-left">
                  <p className={`text-sm font-semibold ${isActive ? 'text-white' : 'text-carbon-600'}`}>
                    {TEMA_LABELS[key]}
                  </p>
                  <p className="text-xs text-carbon-600 font-mono">{t.primary}</p>
                </div>
                {isActive && (
                  <div
                    className="ml-auto w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: t.primary }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Guardar ───────────────────────────────────── */}
      <button
        onClick={handleSave}
        disabled={saving}
        className="btn-oro w-full flex items-center justify-center gap-2"
      >
        {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
        {saving ? 'Guardando...' : 'Guardar cambios'}
      </button>
    </div>
  );
}
