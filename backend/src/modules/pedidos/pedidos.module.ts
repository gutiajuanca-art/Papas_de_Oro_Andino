// ── pedidos.module.ts ─────────────────────────────────────────
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PedidosController } from './pedidos.controller';
import { PedidosService } from './pedidos.service';
import { AuthModule } from '../auth/auth.module';
import { ProductosModule } from '../productos/productos.module';

@Module({
  imports: [
    AuthModule,
    ProductosModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'dev_secret',
      signOptions: { expiresIn: '7d' },
    }),
  ],
  controllers: [PedidosController],
  providers: [PedidosService],
})
export class PedidosModule {}
