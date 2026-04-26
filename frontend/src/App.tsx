import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './hooks/useAuthStore';
import { useTenantStore } from './hooks/useTenantStore';
import { aplicarTema } from './lib/themes';
import { getTenantMe } from './lib/api';
import { initStorage, sanitizeStorage, safeGet } from './lib/storage';

initStorage();
sanitizeStorage();

// Cliente
import OrderPage      from './pages/client/OrderPage';
import MisPedidos     from './pages/client/MisPedidos';

// Admin
import AdminLogin     from './pages/admin/AdminLogin';
import AdminPedidos   from './pages/admin/AdminPedidos';
import AdminClientes  from './pages/admin/AdminClientes';
import AdminProductos from './pages/admin/AdminProductos';
import AdminLayout    from './pages/admin/AdminLayout';
import AdminConfig     from './pages/admin/AdminConfig';
import AdminCategorias from './pages/admin/AdminCategorias';

function decodeJwt(token: string): Record<string, any> {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64));
  } catch {
    return {};
  }
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token        = useAuthStore((s) => s.token);
  const hasHydrated  = useAuthStore((s) => s.hasHydrated);

  // Espera a que Zustand rehidrate desde localStorage antes de decidir.
  // Sin esto, en hardware lento (ej. Raspberry Pi) puede ver token=null
  // y redirigir al login justo cuando navigate('/admin') acaba de llamarse.
  if (!hasHydrated) return null;

  if (!token) return <Navigate to="/admin/login" replace />;
  return <>{children}</>;
}

export default function App() {
  const setTenantConfig = useTenantStore((s) => s.setConfig);

  // Al cargar la app con sesión activa, obtener config real del tenant
  useEffect(() => {
    const token = safeGet('admin_token');
    if (!token) return;
    // Aplicar tema del JWT inmediatamente (sin esperar la red)
    const payload = decodeJwt(token);
    if (payload.tema) aplicarTema(payload.tema);
    // Luego cargar config real de la BD (logo, nombre actualizado, tema)
    getTenantMe()
      .then((res) => {
        setTenantConfig(res.data);
        aplicarTema(res.data.tema);
      })
      .catch(() => {});
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        {/* ── Cliente (acceso por QR) ─────────────────── */}
        <Route path="/order"       element={<OrderPage />} />
        <Route path="/mis-pedidos" element={<MisPedidos />} />

        {/* ── Admin ──────────────────────────────────── */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index          element={<Navigate to="/admin/pedidos" replace />} />
          <Route path="pedidos"   element={<AdminPedidos />} />
          <Route path="clientes"  element={<AdminClientes />} />
          <Route path="productos"   element={<AdminProductos />} />
          <Route path="categorias" element={<AdminCategorias />} />
          <Route path="config"     element={<AdminConfig />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/admin/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
