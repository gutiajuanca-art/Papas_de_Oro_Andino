const APP_VERSION = '2.0.0';
const VERSION_KEY = 'app_storage_version';

export function initStorage(): void {
  try {
    if (localStorage.getItem(VERSION_KEY) !== APP_VERSION) {
      try { localStorage.clear(); } catch {}
      localStorage.setItem(VERSION_KEY, APP_VERSION);
    }
  } catch {}
}

// Verifica que los valores JSON almacenados sean parseables; elimina los corruptos.
export function sanitizeStorage(): void {
  const JSON_KEYS = ['fab-mis-pedidos-pos'];
  for (const key of JSON_KEYS) {
    try {
      const val = localStorage.getItem(key);
      if (val) JSON.parse(val);
    } catch {
      try { localStorage.removeItem(key); } catch {}
    }
  }
}

// ── localStorage (solo tema y posición FAB) ───────────────────

export function safeGet(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function safeSet(key: string, value: string): void {
  console.log('[safeSet] guardando:', key, '→', !!value);
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage lleno: vaciar todo excepto la clave de versión y reintentar
    try {
      const toRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k !== VERSION_KEY) toRemove.push(k);
      }
      toRemove.forEach((k) => { try { localStorage.removeItem(k); } catch {} });
      localStorage.setItem(key, value);
    } catch {}
  }
}

export function safeRemove(key: string): void {
  try { localStorage.removeItem(key); } catch {}
}

// ── sessionStorage (token JWT — se limpia al cerrar el navegador) ─

export function sessionGet(key: string): string | null {
  try { return sessionStorage.getItem(key); } catch { return null; }
}

export function sessionSet(key: string, value: string): void {
  try { sessionStorage.setItem(key, value); } catch {}
}

export function sessionRemove(key: string): void {
  try { sessionStorage.removeItem(key); } catch {}
}
