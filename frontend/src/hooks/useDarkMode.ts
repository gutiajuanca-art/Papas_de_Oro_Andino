import { useState, useEffect } from 'react';
import { safeGet, safeSet } from '../lib/storage';

export function useDarkMode() {
  const [dark, setDark] = useState(() => {
    const saved = safeGet('theme');
    return saved ? saved === 'dark' : true;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('light', !dark);
    safeSet('theme', dark ? 'dark' : 'light');
  }, [dark]);

  return { dark, toggle: () => setDark((d) => !d) };
}
