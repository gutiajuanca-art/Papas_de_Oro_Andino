import { useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { ShoppingBag, Users, Package, LogOut, Settings, Tag, Sun, Moon } from 'lucide-react';
import { useAuthStore } from '../../hooks/useAuthStore';
import { useTenantStore } from '../../hooks/useTenantStore';
import { useDarkMode } from '../../hooks/useDarkMode';
import { aplicarTema } from '../../lib/themes';
import { getTenantMe, getPedidos } from '../../lib/api';
import { usePedidosActivos } from '../../hooks/usePedidosActivos';
import { useAdminSocket } from '../../hooks/useSocket';

export default function AdminLayout() {
  const token     = useAuthStore((s) => s.token);
  const logout    = useAuthStore((s) => s.logout);
  const navigate  = useNavigate();
  const config    = useTenantStore((s) => s.config);
  const setConfig = useTenantStore((s) => s.setConfig);
  const count     = usePedidosActivos((s) => s.count);
  const setCount  = usePedidosActivos((s) => s.setCount);
  const increment = usePedidosActivos((s) => s.increment);
  const decrement = usePedidosActivos((s) => s.decrement);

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

  // Cargar conteo inicial de pedidos activos
  useEffect(() => {
    if (!token) return;
    getPedidos()
      .then((res) => {
        const activos = (res.data?.data ?? []).filter(
          (p: any) => !['entregado', 'cancelado'].includes(p.estado),
        ).length;
        setCount(activos);
      })
      .catch(() => {});
  }, [token]);

  // WebSocket para mantener badge actualizado en tiempo real
  useAdminSocket(
    // nuevo-pedido
    () => increment(),
    // pedido-actualizado
    (pedido) => {
      if (['entregado', 'cancelado'].includes(pedido.estado)) {
        decrement();
      }
    },
  );

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const { dark, toggle } = useDarkMode();
  const nombre   = config?.nombre   || 'Admin';
  const dominio  = config?.dominio  || '';
  const logo_url = config?.logo_url || null;

  return (
    <div className="min-h-dvh bg-carbon-900 flex flex-col max-w-2xl mx-auto">
      {/* Top bar */}
      <header className="sticky top-0 z-20 bg-carbon-900/95 backdrop-blur border-b border-carbon-700 px-4 pt-6 pb-3 safe-top flex items-center justify-between">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {logo_url ? (
            <img
              src={logo_url}
              alt="logo"
              className="w-9 h-9 rounded-xl object-cover flex-shrink-0"
            />
          ) : (
            <span className="text-2xl flex-shrink-0">🥔</span>
          )}
          <div className="min-w-0">
            <h1 className="font-display font-bold text-white text-base leading-none truncate">{nombre}</h1>
            {dominio && <p className="text-xs text-carbon-600 font-mono truncate">{dominio}</p>}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={toggle}
            className="w-9 h-9 bg-carbon-800 border border-carbon-700 rounded-xl flex items-center justify-center active:scale-95 transition-transform"
            title={dark ? 'Modo claro' : 'Modo oscuro'}
          >
            {dark
              ? <Sun size={16} className="text-oro-400" />
              : <Moon size={16} className="text-carbon-400" />}
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 text-carbon-600 hover:text-red-400 transition-colors text-sm"
          >
            <LogOut size={16} />
            <span className="font-medium">Salir</span>
          </button>
        </div>
      </header>

      {/* Page content */}
      <main className="flex-1 overflow-y-auto pb-20">
        <Outlet />
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-2xl mx-auto bg-carbon-800 border-t border-carbon-700 flex safe-bottom z-20">
        {[
          { to: '/admin/pedidos',    Icon: ShoppingBag, label: 'Pedidos',   badge: count },
          { to: '/admin/clientes',   Icon: Users,       label: 'Clientes',  badge: 0 },
          { to: '/admin/productos',  Icon: Package,     label: 'Productos', badge: 0 },
          { to: '/admin/categorias', Icon: Tag,         label: 'Categ.',    badge: 0 },
          { to: '/admin/config',     Icon: Settings,    label: 'Config',    badge: 0 },
        ].map(({ to, Icon, label, badge }) => (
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
            <div className="relative">
              <Icon size={22} />
              {badge > 0 && (
                <span className="absolute -top-1 -right-1 bg-oro-500 text-carbon-900 text-xs font-black w-4 h-4 rounded-full flex items-center justify-center leading-none">
                  {badge > 9 ? '9+' : badge}
                </span>
              )}
            </div>
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
