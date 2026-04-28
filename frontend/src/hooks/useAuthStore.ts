import { create } from 'zustand';
import { loginAdmin } from '../lib/api';
import { aplicarTema } from '../lib/themes';
import { sessionGet, sessionSet, sessionRemove, safeRemove } from '../lib/storage';
import toast from 'react-hot-toast';

function decodeJwt(token: string): Record<string, any> {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64));
  } catch { return {}; }
}

interface AuthState {
  token: string | null;
  hasHydrated: boolean;
  setHasHydrated: (v: boolean) => void;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()((set) => ({
  // sessionStorage es síncrono: el token está disponible en el primer render
  token: sessionGet('admin_token'),
  hasHydrated: true,
  setHasHydrated: (v) => set({ hasHydrated: v }),

  login: async (email, password) => {
    try {
      const res = await loginAdmin(email, password);
      const token = res.data.access_token;
      sessionSet('admin_token', token);
      localStorage.setItem('admin_token', token);
      console.log('[auth] localStorage admin_token guardado:', !!localStorage.getItem('admin_token'));
      set({ token });
      const payload = decodeJwt(token);
      if (payload.tema) aplicarTema(payload.tema);
      return true;
    } catch (err: any) {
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
    sessionRemove('admin_token');
    safeRemove('admin_token');
    set({ token: null });
  },
}));
