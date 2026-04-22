import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { loginAdmin } from '../lib/api';
import { aplicarTema } from '../lib/themes';
import { safeSet, safeRemove } from '../lib/storage';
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

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      hasHydrated: false,
      setHasHydrated: (v) => set({ hasHydrated: v }),

      login: async (email, password) => {
        try {
          const res = await loginAdmin(email, password);
          const token = res.data.access_token;
          safeSet('admin_token', token);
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
        safeRemove('admin_token');
        set({ token: null });
      },
    }),
    {
      name: 'papas-auth',
      partialize: (state) => ({ token: state.token }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
