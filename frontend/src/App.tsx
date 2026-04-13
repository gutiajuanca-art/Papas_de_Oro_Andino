import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './hooks/useAuthStore';
import { useTenantStore } from './hooks/useTenantStore';
import { aplicarTema } from './lib/themes';
import { getTenantMe } from './lib/api';

// Cliente
import OrderPage      from './pages/client/OrderPage';
import MisPedidos     from './pages/client/MisPedidos';

// Admin
import AdminLogin     from './pages/admin/AdminLogin';
import AdminPedidos   from './pages/admin/AdminPedidos';
import AdminClientes  from './pages/admin/AdminClientes';
import AdminProductos from './pages/admin/AdminProductos';
import AdminLayout    from './pages/admin/AdminLayout';
import AdminConfig    from './pages/admin/AdminConfig';

function decodeJwt(token: string): Record<string, any> {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64));
  } catch {
    return {};
  }
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((s) => s.token);
  if (!token) return <Navigate to="/admin/login" replace />;
  return <>{children}</>;
}

export default function App() {
  const setTenantConfig = useTenantStore((s) => s.setConfig);

  // Al cargar la app con sesión activa, obtener config real del tenant
  useEffect(() => {
    const token = localStorage.getItem('admin_token');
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
          <Route path="productos" element={<AdminProductos />} />
          <Route path="config"    element={<AdminConfig />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/admin/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
