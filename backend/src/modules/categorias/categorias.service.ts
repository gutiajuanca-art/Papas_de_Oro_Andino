import {
  Injectable,
  NotFoundException,
  ConflictException,
  Inject,
} from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { IsString, IsOptional, IsBoolean, IsInt, IsNumber, Min } from 'class-validator';
import { PrismaService } from '../../prisma/prisma.service';

export class CreateCategoriaDto {
  @IsString()
  nombre: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsOptional()
  @IsNumber()
  @IsInt()
  @Min(0)
  orden?: number;
}

export class UpdateCategoriaDto {
  @IsOptional()
  @IsString()
  nombre?: string;

  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsOptional()
  @IsBoolean()
  activa?: boolean;

  @IsOptional()
  @IsNumber()
  @IsInt()
  @Min(0)
  orden?: number;
}

const CATEGORIAS_TTL = 300_000; // 5 min

@Injectable()
export class CategoriasService {
  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  private categoriasKey(tenantId?: string) {
    return `categorias:public:${tenantId ?? 'all'}`;
  }

  async findAll(tenantId: string) {
    return this.prisma.categoria.findMany({
      where: { tenant_id: tenantId },
      orderBy: [{ orden: 'asc' }, { nombre: 'asc' }],
    });
  }

  async findAllPublic(tenantId?: string) {
    const key = this.categoriasKey(tenantId);
    const cached = await this.cacheManager.get<any[]>(key);
    if (cached) return cached;

    const categorias = await this.prisma.categoria.findMany({
      where: {
        activa: true,
        ...(tenantId ? { tenant_id: tenantId } : {}),
      },
      orderBy: [{ orden: 'asc' }, { nombre: 'asc' }],
    });

    await this.cacheManager.set(key, categorias, CATEGORIAS_TTL);
    return categorias;
  }

  async create(dto: CreateCategoriaDto, tenantId: string) {
    const categoria = await this.prisma.categoria.create({
      data: { ...dto, tenant_id: tenantId },
    });
    await this.cacheManager.del(this.categoriasKey(tenantId));
    return categoria;
  }

  async update(id: string, dto: UpdateCategoriaDto) {
    const cat = await this.findOne(id);
    const updated = await this.prisma.categoria.update({ where: { id }, data: dto });
    await this.cacheManager.del(this.categoriasKey(cat.tenant_id ?? undefined));
    return updated;
  }

  async remove(id: string, tenantId: string) {
    const cat = await this.findOne(id);
    const count = await this.prisma.producto.count({
      where: { tenant_id: tenantId, categoria: cat.nombre },
    });
    if (count > 0) {
      throw new ConflictException(
        `No se puede eliminar: ${count} producto(s) usa(n) esta categoría`,
      );
    }
    await this.prisma.categoria.delete({ where: { id } });
    await this.cacheManager.del(this.categoriasKey(tenantId));
    return cat;
  }

  private async findOne(id: string) {
    const cat = await this.prisma.categoria.findUnique({ where: { id } });
    if (!cat) throw new NotFoundException(`Categoría ${id} no encontrada`);
    return cat;
  }
}
