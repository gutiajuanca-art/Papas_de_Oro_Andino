import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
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

@Injectable()
export class CategoriasService {
  constructor(private prisma: PrismaService) {}

  async findAll(tenantId: string) {
    return this.prisma.categoria.findMany({
      where: { tenant_id: tenantId },
      orderBy: [{ orden: 'asc' }, { nombre: 'asc' }],
    });
  }

  async findAllPublic(tenantId?: string) {
    return this.prisma.categoria.findMany({
      where: {
        activa: true,
        ...(tenantId ? { tenant_id: tenantId } : {}),
      },
      orderBy: [{ orden: 'asc' }, { nombre: 'asc' }],
    });
  }

  async create(dto: CreateCategoriaDto, tenantId: string) {
    return this.prisma.categoria.create({
      data: { ...dto, tenant_id: tenantId },
    });
  }

  async update(id: string, dto: UpdateCategoriaDto) {
    await this.findOne(id);
    return this.prisma.categoria.update({ where: { id }, data: dto });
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
    return this.prisma.categoria.delete({ where: { id } });
  }

  private async findOne(id: string) {
    const cat = await this.prisma.categoria.findUnique({ where: { id } });
    if (!cat) throw new NotFoundException(`Categoría ${id} no encontrada`);
    return cat;
  }
}
