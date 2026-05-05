import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { IsString, IsOptional, IsNumber, IsBoolean, Min } from 'class-validator';
import { PrismaService } from '../../prisma/prisma.service';

export class CreateProductoDto {
  @IsString()
  nombre: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsNumber()
  @Min(0)
  precio_base: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  precio_mayorista_base?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  min_cantidad_mayorista?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  stock?: number;

  @IsOptional()
  @IsString()
  imagen_url?: string;

  @IsOptional()
  @IsString()
  categoria?: string;
}

export class UpdateProductoDto {
  @IsOptional()
  @IsString()
  nombre?: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  precio_base?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  precio_mayorista_base?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  min_cantidad_mayorista?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  stock?: number;

  @IsOptional()
  @IsString()
  imagen_url?: string;

  @IsOptional()
  @IsString()
  categoria?: string;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

const CATALOGO_TTL = 300_000; // 5 min

@Injectable()
export class ProductosService {
  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  private catalogoKey(tenantId?: string) {
    return `catalogo:${tenantId ?? 'all'}`;
  }

  private async invalidateCache(tenantId?: string | null) {
    const keys = new Set([
      this.catalogoKey(tenantId ?? undefined),
      this.catalogoKey(undefined), // clave 'catalogo:all' usada por el cliente
    ]);
    await Promise.all([...keys].map((k) => this.cacheManager.del(k)));
  }

  // Catálogo público con precio ya calculado para un cliente
  async findAllPublic(margen: number = 0, tenantId?: string) {
    const key = this.catalogoKey(tenantId);
    const cached = await this.cacheManager.get<any[]>(key);
    if (cached) return cached;

    const productos = await this.prisma.producto.findMany({
      where: {
        activo: true,
        stock: { gt: 0 },
        ...(tenantId ? { tenant_id: tenantId } : {}),
      },
      orderBy: [{ categoria: 'asc' }, { nombre: 'asc' }],
    });

    const result = productos.map((p) => ({
      ...p,
      precio_final: p.precio_base,
      precio_mayorista_final: p.precio_mayorista_base ?? null,
    }));

    await this.cacheManager.set(key, result, CATALOGO_TTL);
    return result;
  }

  // Admin: todos los productos del tenant
  async findAll(tenantId: string) {
    return this.prisma.producto.findMany({
      where: { tenant_id: tenantId },
      orderBy: [{ categoria: 'asc' }, { nombre: 'asc' }],
    });
  }

  async findOne(id: string) {
    const p = await this.prisma.producto.findUnique({ where: { id } });
    if (!p) throw new NotFoundException(`Producto ${id} no encontrado`);
    return p;
  }

  async create(dto: CreateProductoDto, tenantId: string) {
    const producto = await this.prisma.producto.create({
      data: { ...dto, tenant_id: tenantId },
    });
    await this.invalidateCache(tenantId);
    return producto;
  }

  async update(id: string, dto: UpdateProductoDto) {
    await this.findOne(id);
    const producto = await this.prisma.producto.update({ where: { id }, data: dto });
    await this.invalidateCache(producto.tenant_id);
    return producto;
  }

  async remove(id: string) {
    await this.findOne(id);
    const producto = await this.prisma.producto.update({
      where: { id },
      data: { activo: false },
    });
    await this.invalidateCache(producto.tenant_id);
    return producto;
  }

  async permanentDelete(id: string) {
    const producto = await this.findOne(id);
    const pedidos = await this.prisma.pedidoItem.count({ where: { producto_id: id } });
    if (pedidos > 0) {
      throw new BadRequestException('TIENE_PEDIDOS');
    }
    await this.prisma.producto.delete({ where: { id } });
    await this.invalidateCache(producto.tenant_id);
  }

  async ajustarStock(id: string, cantidad: number) {
    const producto = await this.prisma.producto.update({
      where: { id },
      data: { stock: { decrement: cantidad } },
    });
    await this.invalidateCache(producto.tenant_id);
    return producto;
  }
}
