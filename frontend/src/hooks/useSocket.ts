import { useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from './useAuthStore';

let socketInstance: Socket | null = null;

export const useAdminSocket = (
  onNuevoPedido: (pedido: any) => void,
  onPedidoActualizado: (pedido: any) => void,
) => {
  const token = useAuthStore((s) => s.token);

  useEffect(() => {
    if (!token) return;

    const baseUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || '';
    socketInstance = io(`${baseUrl}/pedidos`, {
      auth: { token },
      transports: ['websocket'],
    });

    socketInstance.on('nuevo-pedido', onNuevoPedido);
    socketInstance.on('pedido-actualizado', onPedidoActualizado);

    return () => {
      socketInstance?.disconnect();
      socketInstance = null;
    };
  }, [token]);
};

export const useClienteSocket = (
  clienteId: string,
  onUpdate: (pedido: any) => void,
) => {
  useEffect(() => {
    if (!clienteId) return;
    const baseUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || '';
    const socket = io(`${baseUrl}/pedidos`, { transports: ['websocket'] });

    socket.on('connect', () => {
      socket.emit('watch-pedido', clienteId);
    });
    socket.on('mi-pedido-actualizado', onUpdate);

    return () => {
      socket.disconnect();
    };
  }, [clienteId]);
};
