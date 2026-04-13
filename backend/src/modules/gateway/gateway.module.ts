import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PedidosGateway } from './pedidos.gateway';

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'dev_secret',
    }),
  ],
  providers: [PedidosGateway],
  exports: [PedidosGateway],
})
export class GatewayModule {}
