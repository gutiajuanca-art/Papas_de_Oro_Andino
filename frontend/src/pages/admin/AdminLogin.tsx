import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuthStore } from '../../hooks/useAuthStore';

export default function AdminLogin() {
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [show,     setShow]     = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  const login    = useAuthStore((s) => s.login);
  const navigate = useNavigate();

  const handleSubmit = async () => {
    if (!email || !password) return;
    setLoading(true);
    setError('');
    const ok = await login(email, password);
    console.log('[handleSubmit] login retornó:', ok);
    if (ok) {
      console.log('[handleSubmit] navegando a /admin...');
      navigate('/admin', { replace: true });
    } else {
      setError('Email o contraseña incorrectos');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-dvh bg-carbon-900 flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          <div className="text-6xl mb-4">🥔</div>
          <h1 className="font-display text-3xl font-bold text-white">Papas de Oro</h1>
          <p className="text-carbon-600 mt-1 font-mono text-sm">Panel de administración</p>
        </div>

        <div className="card space-y-4">
          <div>
            <label className="text-xs font-mono text-carbon-600 uppercase tracking-wider block mb-2">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              className="input"
              placeholder="admin@papasdeoro.com"
              autoFocus
              autoCapitalize="none"
            />
          </div>

          <div>
            <label className="text-xs font-mono text-carbon-600 uppercase tracking-wider block mb-2">
              Contraseña
            </label>
            <div className="relative">
              <input
                type={show ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                className="input pr-12"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-carbon-600"
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-red-400 text-sm font-mono text-center">{error}</p>
          )}

          <button
            onClick={handleSubmit}
            disabled={loading || !email || !password}
            className="btn-oro w-full flex items-center justify-center gap-2"
          >
            {loading && <Loader2 size={16} className="animate-spin" />}
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </div>

        <p className="text-center text-carbon-600 text-xs font-mono mt-8">
          Andino Distribution System v2.0
        </p>
      </div>
    </div>
  );
}
