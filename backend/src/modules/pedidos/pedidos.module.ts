import { Module } from '@nestjs/common';
import { PedidosController } from './pedidos.controller';
import { PedidosService } from './pedidos.service';
import { AuthModule } from '../auth/auth.module';
import { ProductosModule } from '../productos/productos.module';
import { GatewayModule } from '../gateway/gateway.module';

@Module({
  imports: [AuthModule, ProductosModule, GatewayModule],
  controllers: [PedidosController],
  providers: [PedidosService],
  exports: [PedidosService],
})
export class PedidosModule {}
