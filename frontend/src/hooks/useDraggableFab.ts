import { useCallback, useEffect, useRef, useState } from 'react';
import { safeGet, safeSet } from '../lib/storage';

interface Pos { x: number; y: number }

const STORAGE_KEY = 'fab-mis-pedidos-pos';
const FAB_W = 130;
const FAB_H = 40;

function clamp(pos: Pos): Pos {
  const maxX = window.innerWidth  - FAB_W - 8;
  const maxY = window.innerHeight - FAB_H - 8;
  return {
    x: Math.max(8, Math.min(pos.x, maxX)),
    y: Math.max(8, Math.min(pos.y, maxY)),
  };
}

function defaultPos(): Pos {
  return clamp({ x: window.innerWidth - FAB_W - 16, y: 112 });
}

function loadPos(): Pos {
  try {
    const raw = safeGet(STORAGE_KEY);
    if (raw) return clamp(JSON.parse(raw));
  } catch {}
  return defaultPos();
}

export function useDraggableFab() {
  const [pos, setPos]       = useState<Pos>({ x: 0, y: 0 });
  const [mounted, setMounted] = useState(false);
  const dragging  = useRef(false);
  const moved     = useRef(false);
  const origin    = useRef<{ px: number; py: number; cx: number; cy: number }>({ px: 0, py: 0, cx: 0, cy: 0 });

  useEffect(() => {
    setPos(loadPos());
    setMounted(true);
  }, []);

  const startDrag = useCallback((clientX: number, clientY: number, curPos: Pos) => {
    dragging.current = true;
    moved.current    = false;
    origin.current   = { px: curPos.x, py: curPos.y, cx: clientX, cy: clientY };
  }, []);

  const moveDrag = useCallback((clientX: number, clientY: number) => {
    if (!dragging.current) return;
    const dx = clientX - origin.current.cx;
    const dy = clientY - origin.current.cy;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved.current = true;
    setPos(clamp({ x: origin.current.px + dx, y: origin.current.py + dy }));
  }, []);

  const endDrag = useCallback((finalPos: Pos) => {
    if (!dragging.current) return;
    dragging.current = false;
    const clamped = clamp(finalPos);
    setPos(clamped);
    safeSet(STORAGE_KEY, JSON.stringify(clamped));
  }, []);

  // Mouse handlers
  const onMouseDown = useCallback((e: React.MouseEvent) => {
    startDrag(e.clientX, e.clientY, pos);

    const onMove = (ev: MouseEvent) => moveDrag(ev.clientX, ev.clientY);
    const onUp   = (ev: MouseEvent) => {
      endDrag({ x: origin.current.px + (ev.clientX - origin.current.cx), y: origin.current.py + (ev.clientY - origin.current.cy) });
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup',   onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup',   onUp);
  }, [pos, startDrag, moveDrag, endDrag]);

  // Touch handlers
  const onTouchStart = useCallback((e: React.TouchEvent) => {
    const t = e.touches[0];
    startDrag(t.clientX, t.clientY, pos);
  }, [pos, startDrag]);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    const t = e.touches[0];
    moveDrag(t.clientX, t.clientY);
    if (moved.current) e.preventDefault();
  }, [moveDrag]);

  const onTouchEnd = useCallback((e: React.TouchEvent) => {
    const t = e.changedTouches[0];
    endDrag({ x: origin.current.px + (t.clientX - origin.current.cx), y: origin.current.py + (t.clientY - origin.current.cy) });
  }, [endDrag]);

  return {
    mounted,
    pos,
    wasDragged: () => moved.current,
    handlers: { onMouseDown, onTouchStart, onTouchMove, onTouchEnd },
  };
}
