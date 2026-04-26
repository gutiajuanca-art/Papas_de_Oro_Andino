const APP_VERSION = '1.0.0';
const VERSION_KEY = 'app_storage_version';
const TOKEN_KEYS  = ['papas-auth', 'admin_token'];

export function initStorage(): void {
  try {
    if (localStorage.getItem(VERSION_KEY) !== APP_VERSION) {
      _clearExceptTokens();
      localStorage.setItem(VERSION_KEY, APP_VERSION);
    }
  } catch {}
}

// Verifica que los valores JSON almacenados sean parseables; elimina los corruptos.
export function sanitizeStorage(): void {
  const JSON_KEYS = ['papas-auth', 'fab-mis-pedidos-pos'];
  for (const key of JSON_KEYS) {
    try {
      const val = localStorage.getItem(key);
      if (val) JSON.parse(val);
    } catch {
      try { localStorage.removeItem(key); } catch {}
    }
  }
}

// Elimina items no críticos (preserva tokens y clave de versión).
function _clearNonCritical(): void {
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && !TOKEN_KEYS.includes(k) && k !== VERSION_KEY) toRemove.push(k);
    }
    toRemove.forEach((k) => { try { localStorage.removeItem(k); } catch {} });
  } catch {}
}

// Limpia todo excepto los tokens JWT.
function _clearExceptTokens(): void {
  try {
    const saved: [string, string][] = [];
    for (const key of TOKEN_KEYS) {
      const val = localStorage.getItem(key);
      if (val !== null) saved.push([key, val]);
    }
    localStorage.clear();
    for (const [k, v] of saved) {
      try { localStorage.setItem(k, v); } catch {}
    }
  } catch {}
}

export function safeGet(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function safeSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage lleno: limpiar items no críticos y reintentar
    _clearNonCritical();
    try {
      localStorage.setItem(key, value);
    } catch {
      // Sigue lleno: limpiar todo excepto tokens y reintentar
      _clearExceptTokens();
      try { localStorage.setItem(VERSION_KEY, APP_VERSION); } catch {}
      try { localStorage.setItem(key, value); } catch {}
    }
  }
}

export function safeRemove(key: string): void {
  try { localStorage.removeItem(key); } catch {}
}
