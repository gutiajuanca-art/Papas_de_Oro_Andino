import { useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { ShoppingBag, Users, Package, LogOut, Settings } from 'lucide-react';
import { useAuthStore } from '../../hooks/useAuthStore';
import { useTenantStore } from '../../hooks/useTenantStore';
import { aplicarTema } from '../../lib/themes';
import { getTenantMe } from '../../lib/api';

const NAV = [
  { to: '/admin/pedidos',   icon: ShoppingBag, label: 'Pedidos'   },
  { to: '/admin/clientes',  icon: Users,        label: 'Clientes'  },
  { to: '/admin/productos', icon: Package,      label: 'Productos' },
  { to: '/admin/config',    icon: Settings,     label: 'Config'    },
];

export default function AdminLayout() {
  const token     = useAuthStore((s) => s.token);
  const logout    = useAuthStore((s) => s.logout);
  const navigate  = useNavigate();
  const config    = useTenantStore((s) => s.config);
  const setConfig = useTenantStore((s) => s.setConfig);

  // Cargar config real del tenant al montar
  useEffect(() => {
    if (!token) return;
    getTenantMe()
      .then((res) => {
        setConfig(res.data);
        aplicarTema(res.data.tema);
      })
      .catch(() => {});
  }, [token]);

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const nombre   = config?.nombre   || 'Admin';
  const dominio  = config?.dominio  || '';
  const logo_url = config?.logo_url || null;

  return (
    <div className="min-h-dvh bg-carbon-900 flex flex-col max-w-2xl mx-auto">
      {/* Top bar */}
      <header className="sticky top-0 z-20 bg-carbon-900/95 backdrop-blur border-b border-carbon-700 px-4 py-3 safe-top flex items-center justify-between">
        <div className="flex items-center gap-2">
          {logo_url ? (
            <img
              src={logo_url}
              alt="logo"
              className="w-9 h-9 rounded-xl object-cover flex-shrink-0"
            />
          ) : (
            <span className="text-2xl">🥔</span>
          )}
          <div>
            <h1 className="font-display font-bold text-white text-base leading-none">{nombre}</h1>
            {dominio && <p className="text-xs text-carbon-600 font-mono">{dominio}</p>}
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-carbon-600 hover:text-red-400 transition-colors text-sm"
        >
          <LogOut size={16} />
          <span className="font-medium">Salir</span>
        </button>
      </header>

      {/* Page content */}
      <main className="flex-1 overflow-y-auto pb-20">
        <Outlet />
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-2xl mx-auto bg-carbon-800 border-t border-carbon-700 flex safe-bottom z-20">
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center gap-1 py-3 text-xs font-medium transition-colors ${
                isActive ? 'text-white' : 'text-carbon-600'
              }`
            }
            style={({ isActive }) =>
              isActive ? { color: 'var(--color-primary)' } : undefined
            }
          >
            <Icon size={22} />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
