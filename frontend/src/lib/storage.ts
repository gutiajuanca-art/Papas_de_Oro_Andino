const STORAGE_VERSION = '3';
const VERSION_KEY = 'app_storage_version';
// Keys que pueden tener estructuras incompatibles entre versiones
const MANAGED_KEYS = ['papas-auth', 'theme', 'fab-mis-pedidos-pos'];

export function initStorage(): void {
  try {
    const stored = localStorage.getItem(VERSION_KEY);
    if (stored !== STORAGE_VERSION) {
      MANAGED_KEYS.forEach((k) => { try { localStorage.removeItem(k); } catch {} });
      localStorage.setItem(VERSION_KEY, STORAGE_VERSION);
    }
  } catch {}
}

export function safeGet(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function safeSet(key: string, value: string): void {
  try { localStorage.setItem(key, value); } catch {}
}

export function safeRemove(key: string): void {
  try { localStorage.removeItem(key); } catch {}
}
