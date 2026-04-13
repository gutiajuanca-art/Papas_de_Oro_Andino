import { create } from 'zustand';
import { Producto } from '../lib/api';

export interface CartItem {
  producto: Producto;
  cantidad: number;
}

interface CartState {
  items: CartItem[];
  clienteId: string | null;
  setCliente: (id: string) => void;
  add: (producto: Producto) => void;
  remove: (productoId: string) => void;
  update: (productoId: string, cantidad: number) => void;
  clear: () => void;
  total: () => number;
  count: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  clienteId: null,

  setCliente: (id) => set({ clienteId: id }),

  add: (producto) => {
    const items = get().items;
    const existing = items.find((i) => i.producto.id === producto.id);
    if (existing) {
      set({
        items: items.map((i) =>
          i.producto.id === producto.id
            ? { ...i, cantidad: i.cantidad + 1 }
            : i,
        ),
      });
    } else {
      set({ items: [...items, { producto, cantidad: 1 }] });
    }
  },

  remove: (productoId) =>
    set({ items: get().items.filter((i) => i.producto.id !== productoId) }),

  update: (productoId, cantidad) => {
    if (cantidad <= 0) {
      get().remove(productoId);
      return;
    }
    set({
      items: get().items.map((i) =>
        i.producto.id === productoId ? { ...i, cantidad } : i,
      ),
    });
  },

  clear: () => set({ items: [] }),

  total: () =>
    get().items.reduce(
      (acc, i) => acc + i.producto.precio_final * i.cantidad,
      0,
    ),

  count: () => get().items.reduce((acc, i) => acc + i.cantidad, 0),
}));
