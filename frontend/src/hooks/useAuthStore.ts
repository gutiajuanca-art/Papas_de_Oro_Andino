import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { loginAdmin } from '../lib/api';
import { aplicarTema } from '../lib/themes';
import toast from 'react-hot-toast';

function decodeJwt(token: string): Record<string, any> {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64));
  } catch { return {}; }
}

interface AuthState {
  token: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,

      login: async (email, password) => {
        try {
          const res = await loginAdmin(email, password);
          console.log('[login] response:', res.status, res.data);
          const token = res.data.access_token;
          console.log('[login] token extraído:', token ? token.slice(0, 20) + '...' : 'UNDEFINED');
          localStorage.setItem('admin_token', token);
          set({ token });
          console.log('[login] store actualizado, retornando true');
          const payload = decodeJwt(token);
          if (payload.tema) aplicarTema(payload.tema);
          return true;
        } catch (err: any) {
          console.log('[login] ERROR:', err?.response?.status, err?.message, err);
          const status = err?.response?.status;
          if (!status) {
            toast.error('No se pudo conectar con el servidor');
          } else if (status === 401) {
            toast.error('Email o contraseña incorrectos');
          } else {
            toast.error(`Error al iniciar sesión (${status})`);
          }
          return false;
        }
      },

      logout: () => {
        localStorage.removeItem('admin_token');
        set({ token: null });
      },
    }),
    { name: 'papas-auth' },
  ),
);
