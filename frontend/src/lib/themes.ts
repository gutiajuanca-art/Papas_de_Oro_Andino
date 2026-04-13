export const TEMAS = {
  oro: {
    primary:     '#f59e0b',
    primaryHov:  '#fbbf24',
    primaryAct:  '#d97706',
    primaryText: '#1c1917',
    name:        'Oro Andino',
  },
  verde: {
    primary:     '#22c55e',
    primaryHov:  '#4ade80',
    primaryAct:  '#16a34a',
    primaryText: '#ffffff',
    name:        'Verde Selva',
  },
  azul: {
    primary:     '#3b82f6',
    primaryHov:  '#60a5fa',
    primaryAct:  '#2563eb',
    primaryText: '#ffffff',
    name:        'Azul Cielo',
  },
  rojo: {
    primary:     '#ef4444',
    primaryHov:  '#f87171',
    primaryAct:  '#dc2626',
    primaryText: '#ffffff',
    name:        'Rojo Andino',
  },
} as const;

export type TemaKey = keyof typeof TEMAS;

export function aplicarTema(tema: string = 'oro') {
  const key = (tema in TEMAS ? tema : 'oro') as TemaKey;
  const t = TEMAS[key];
  const root = document.documentElement;
  root.style.setProperty('--color-primary',      t.primary);
  root.style.setProperty('--color-primary-hov',  t.primaryHov);
  root.style.setProperty('--color-primary-act',  t.primaryAct);
  root.style.setProperty('--color-primary-text', t.primaryText);
  root.setAttribute('data-tema', key);
}
