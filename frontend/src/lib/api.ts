// src/lib/api.ts
import axios from 'axios';
import { sessionGet, sessionRemove } from './storage';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
});

// Inyectar token JWT y dominio en cada request
api.interceptors.request.use((config) => {
  const token = sessionGet('admin_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;

  // Detectar tenant automáticamente por el hostname del navegador
  config.headers['x-tenant-domain'] = window.location.hostname;

  return config;
});

// Redirigir al login si 401
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      sessionRemove('admin_token');
      if (window.location.pathname.startsWith('/admin')) {
        window.location.href = '/admin/login';
      }
    }
    return Promise.reject(err);
  },
);

export default api;

// ── Tipos ─────────────────────────────────────────────────────
export type EstadoPedido =
  | 'pendiente' | 'aceptado' | 'en_proceso'
  | 'en_camino' | 'pagado' | 'entregado' | 'cancelado';

export interface Cliente {
  id: string;
  nombre: string;
  direccion: string;
  telefono?: string;
  lat?: number;
  lng?: number;
  accuracy?: number;
  margen: number;
  qr_code: string;
  activo: boolean;
  notas?: string;
  createdAt: string;
}

export interface Producto {
  id: string;
  nombre: string;
  descripcion?: string;
  precio_base: number;
  precio_final: number; // con margen
  precio_mayorista_base?: number | null;
  precio_mayorista_final?: number | null; // precio mayorista con margen
  min_cantidad_mayorista?: number | null;
  stock: number;
  imagen_url?: string;
  categoria?: string;
  activo: boolean;
}

export interface PedidoItem {
  id: string;
  producto_id: string;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
  producto: Producto;
}

export interface Pedido {
  id: string;
  cliente_id: string;
  estado: EstadoPedido;
  total: number;
  monto_pagado: number;
  deuda: number;
  tiempo_estimado?: number;
  notas?: string;
  notas_admin?: string;
  createdAt: string;
  updatedAt: string;
  cliente?: Cliente;
  items: PedidoItem[];
}

export interface PagoCliente {
  id: string;
  cliente_id: string;
  pedido_id: string | null;
  monto: number;
  concepto?: string;
  createdAt: string;
  pedido?: {
    id: string;
    total: number;
    estado: EstadoPedido;
    createdAt: string;
  };
}

export interface DeudaCliente {
  total_deuda: number;
  cantidad_deudas: number;
  pedidos: {
    id: string;
    total: number;
    monto_pagado: number;
    deuda: number;
    estado: EstadoPedido;
    createdAt: string;
  }[];
}

// ── Funciones de API ──────────────────────────────────────────

// Auth
export const loginAdmin = (email: string, password: string) =>
  api.post<{ access_token: string }>('/auth/login', { email, password });

// Uploads
export const uploadImagen = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await api.post<{ url: string }>('/uploads/imagen', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.url;
};

export const uploadLogo = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await api.post<{ url: string }>('/uploads/logo', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.url;
};

// Paginación
export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  totalPages: number;
}

// Clientes
export const getClientePublic = (id: string) =>
  api.get<Cliente>(`/clientes/public/${id}`);
export const validarDni = (cliente_id: string, dni: string) =>
  api.post<Cliente>('/clientes/validar-dni', { cliente_id, dni });
export const getClientes = (page = 1, limit = 20) =>
  api.get<Paginated<Cliente>>(`/clientes?page=${page}&limit=${limit}`);
export const getCliente = (id: string) => api.get<Cliente>(`/clientes/${id}`);
export const createCliente = (data: Partial<Cliente>) =>
  api.post<Cliente>('/clientes', data);
export const updateCliente = (id: string, data: Partial<Cliente>) =>
  api.patch<Cliente>(`/clientes/${id}`, data);
export const deleteCliente = (id: string) => api.delete(`/clientes/${id}`);
export const getQR = (id: string) =>
  api.get<{ qr_url: string; qr_image: string }>(`/clientes/${id}/qr`);

// Tenant config
export interface TenantConfig {
  id: string;
  nombre: string;
  dominio: string;
  logo_url?: string;
  tema: string;
  plan: string;
  activo: boolean;
}
export interface TenantPublicConfig {
  nombre: string;
  logo_url?: string | null;
  tema: string;
}
export const getTenantMe = () => api.get<TenantConfig>('/tenants/me');
export const updateTenantMe = (data: Partial<TenantConfig>) =>
  api.patch<TenantConfig>('/tenants/me', data);
export const getTenantPublicConfig = () =>
  api.get<TenantPublicConfig>('/tenants/public');

// Categorías
export interface Categoria {
  id: string;
  nombre: string;
  descripcion?: string;
  activa: boolean;
  orden: number;
}
export const getCategorias = () => api.get<Categoria[]>('/categorias');
export const getCategoriasPublic = () => api.get<Categoria[]>('/categorias/public');
export const createCategoria = (data: Partial<Categoria>) =>
  api.post<Categoria>('/categorias', data);
export const updateCategoria = (id: string, data: Partial<Categoria>) =>
  api.patch<Categoria>(`/categorias/${id}`, data);
export const deleteCategoria = (id: string) => api.delete(`/categorias/${id}`);

// Productos
export const getCatalogo = (margen: number) =>
  api.get<Producto[]>(`/productos/catalogo?margen=${margen}`);
export const getProductos = () => api.get<Producto[]>('/productos');
export const createProducto = (data: Partial<Producto>) =>
  api.post<Producto>('/productos', data);
export const updateProducto = (id: string, data: Partial<Producto>) =>
  api.patch<Producto>(`/productos/${id}`, data);
export const deleteProducto = (id: string) => api.delete(`/productos/${id}`);
export const permanentDeleteProducto = (id: string) => api.delete(`/productos/${id}/permanent`);

// Pedidos
export const getPedidosCliente = (clienteId: string) =>
  api.get<{ activo: Pedido | null; historial: Pedido[] }>(
    `/pedidos/cliente/${clienteId}`,
  );
export const createPedido = (data: {
  cliente_id: string;
  items: { producto_id: string; cantidad: number }[];
  notas?: string;
}) => api.post<Pedido>('/pedidos', data);
export const getPedidos = (estado?: EstadoPedido, page = 1, limit = 20) => {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (estado) params.set('estado', estado);
  return api.get<Paginated<Pedido>>(`/pedidos?${params}`);
};
export const getPedido = (id: string) => api.get<Pedido>(`/pedidos/${id}`);
export const actualizarEstado = (
  id: string,
  estado: EstadoPedido,
  extras?: { tiempo_estimado?: number; notas_admin?: string },
) => api.patch<Pedido>(`/pedidos/${id}/estado`, { estado, ...extras });
export const registrarPago = (pedidoId: string, monto: number, concepto?: string) =>
  api.patch<Pedido>(`/pedidos/${pedidoId}/registrar-pago`, { monto, concepto });

export const getDeudaCliente = (id: string) =>
  api.get<DeudaCliente>(`/clientes/${id}/deuda`);
export const getHistorialPagos = (id: string) =>
  api.get<PagoCliente[]>(`/clientes/${id}/historial-pagos`);
