import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { CacheModule } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-ioredis-yet';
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
    // Rate limiting: 60 req/min por IP (endpoints específicos pueden sobrescribir)
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 60 }]),
    // Caché Redis global
    CacheModule.registerAsync({
      isGlobal: true,
      useFactory: async () => {
        const raw = process.env.REDIS_URL || 'redis://redis:6379';
        const parsed = new URL(raw);
        return {
          store: await redisStore({
            host: parsed.hostname,
            port: Number(parsed.port) || 6379,
          }),
          ttl: 300_000,
        };
      },
    }),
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
