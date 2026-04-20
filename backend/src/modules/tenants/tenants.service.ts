import { Injectable, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { IsOptional, IsString } from 'class-validator';
import { PrismaService } from '../../prisma/prisma.service';

export class UpdateTenantDto {
  @IsOptional()
  @IsString()
  nombre?: string;

  @IsOptional()
  @IsString()
  logo_url?: string;

  @IsOptional()
  @IsString()
  tema?: string;
}

const CONFIG_TTL = 600_000; // 10 min

@Injectable()
export class TenantsService {
  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  private configKey(tenantId: string) {
    return `config:public:${tenantId}`;
  }

  async findById(id: string) {
    return this.prisma.tenant.findUnique({ where: { id } });
  }

  async findByDomain(dominio: string) {
    return this.prisma.tenant.findUnique({ where: { dominio } });
  }

  async findPublicConfig(tenantId: string) {
    const key = this.configKey(tenantId);
    const cached = await this.cacheManager.get<object>(key);
    if (cached) return cached;

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { nombre: true, logo_url: true, tema: true },
    });

    if (tenant) {
      await this.cacheManager.set(key, tenant, CONFIG_TTL);
    }
    return tenant;
  }

  async update(id: string, dto: UpdateTenantDto) {
    const tenant = await this.prisma.tenant.update({ where: { id }, data: dto });
    await this.cacheManager.del(this.configKey(id));
    return tenant;
  }
}
