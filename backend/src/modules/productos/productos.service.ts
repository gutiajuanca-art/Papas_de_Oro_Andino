// ── productos.service.ts ──────────────────────────────────────
import { Injectable, NotFoundException } from '@nestjs/common';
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

@Injectable()
export class ProductosService {
  constructor(private prisma: PrismaService) {}

  // Catálogo público con precio ya calculado para un cliente
  async findAllPublic(margen: number = 0, tenantId?: string) {
    const productos = await this.prisma.producto.findMany({
      where: {
        activo: true,
        stock: { gt: 0 },
        ...(tenantId ? { tenant_id: tenantId } : {}),
      },
      orderBy: [{ categoria: 'asc' }, { nombre: 'asc' }],
    });

    return productos.map((p) => ({
      ...p,
      precio_final: Math.round(p.precio_base * (1 + margen) * 100) / 100,
      precio_mayorista_final: p.precio_mayorista_base
        ? Math.round(p.precio_mayorista_base * (1 + margen) * 100) / 100
        : null,
    }));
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
    return this.prisma.producto.create({ data: { ...dto, tenant_id: tenantId } });
  }

  async update(id: string, dto: UpdateProductoDto) {
    await this.findOne(id);
    return this.prisma.producto.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.producto.update({
      where: { id },
      data: { activo: false },
    });
  }

  async ajustarStock(id: string, cantidad: number) {
    return this.prisma.producto.update({
      where: { id },
      data: { stock: { decrement: cantidad } },
    });
  }
}
