import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module';
import { ClientesModule } from './modules/clientes/clientes.module';
import { ProductosModule } from './modules/productos/productos.module';
import { PedidosModule } from './modules/pedidos/pedidos.module';
import { AuthModule } from './modules/auth/auth.module';
import { HealthModule } from './modules/health/health.module';
import { UploadsModule } from './modules/uploads/uploads.module';
import { TenantsModule } from './modules/tenants/tenants.module';
import { GatewayModule } from './modules/gateway/gateway.module';
import { CategoriasModule } from './modules/categorias/categorias.module';

@Module({
  imports: [
    // Rate limiting: 100 req/min por IP
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    PrismaModule,
    AuthModule,
    ClientesModule,
    ProductosModule,
    PedidosModule,
    HealthModule,
    UploadsModule,
    TenantsModule,
    GatewayModule,
    CategoriasModule,
  ],
})
export class AppModule {}
