import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: '/pedidos',
})
export class PedidosGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;

  constructor(private jwtService: JwtService) {}

  handleConnection(client: Socket) {
    const token =
      (client.handshake.auth?.token as string) ||
      (client.handshake.query?.token as string);
    try {
      const payload = this.jwtService.verify(token, {
        secret: process.env.JWT_SECRET || 'dev_secret',
      });
      client.data.user = payload;
      if (payload.rol === 'admin') client.join('admin');
    } catch {
      // Clientes sin token también se conectan para recibir updates de su pedido
    }
  }

  handleDisconnect(_client: Socket) {}

  @SubscribeMessage('join-admin')
  handleJoinAdmin(client: Socket) {
    client.join('admin');
  }

  @SubscribeMessage('watch-pedido')
  handleWatchPedido(client: Socket, clienteId: string) {
    client.join(`cliente-${clienteId}`);
  }

  emitPedidoActualizado(pedido: any) {
    this.server.to('admin').emit('pedido-actualizado', pedido);
    this.server
      .to(`cliente-${pedido.cliente_id}`)
      .emit('mi-pedido-actualizado', pedido);
  }

  emitNuevoPedido(pedido: any) {
    this.server.to('admin').emit('nuevo-pedido', pedido);
  }
}
