// ── clientes.service.ts ───────────────────────────────────────
import { Injectable, NotFoundException, UnauthorizedException, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { IsString, IsOptional, IsNumber, IsBoolean, Min, Max } from 'class-validator';
import { PrismaService } from '../../prisma/prisma.service';
import * as QRCode from 'qrcode';

export class CreateClienteDto {
  @IsString()
  nombre: string;

  @IsString()
  direccion: string;

  @IsOptional()
  @IsString()
  telefono?: string;

  @IsOptional()
  @IsNumber()
  lat?: number;

  @IsOptional()
  @IsNumber()
  lng?: number;

  @IsOptional()
  @IsNumber()
  accuracy?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(2)
  margen?: number;

  @IsOptional()
  @IsString()
  notas?: string;

  @IsOptional()
  @IsString()
  dni?: string;
}

export class UpdateClienteDto {
  @IsOptional()
  @IsString()
  nombre?: string;

  @IsOptional()
  @IsString()
  direccion?: string;

  @IsOptional()
  @IsString()
  telefono?: string;

  @IsOptional()
  @IsNumber()
  lat?: number;

  @IsOptional()
  @IsNumber()
  lng?: number;

  @IsOptional()
  @IsNumber()
  accuracy?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(2)
  margen?: number;

  @IsOptional()
  @IsString()
  notas?: string;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;

  @IsOptional()
  @IsString()
  dni?: string;
}

const CLIENTE_PUBLIC_TTL = 300_000; // 5 min — nombre/dirección/margen cambian raramente

@Injectable()
export class ClientesService {
  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  private clientePublicKey(id: string) { return `cliente:public:${id}`; }

  async findAll(tenantId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where = { activo: true, tenant_id: tenantId };

    const [data, total] = await Promise.all([
      this.prisma.cliente.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { pedidos: true } } },
      }),
      this.prisma.cliente.count({ where }),
    ]);

    return { data, total, page, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string) {
    const cliente = await this.prisma.cliente.findUnique({
      where: { id },
      include: {
        pedidos: {
          take: 5,
          orderBy: { createdAt: 'desc' },
          include: { items: { include: { producto: true } } },
        },
      },
    });

    if (!cliente) throw new NotFoundException(`Cliente ${id} no encontrado`);
    return cliente;
  }

  // Acceso público por client_id (para QR)
  async findByIdPublic(id: string) {
    const key = this.clientePublicKey(id);
    const cached = await this.cacheManager.get<any>(key);
    if (cached) return cached;

    const cliente = await this.prisma.cliente.findUnique({
      where: { id, activo: true },
      select: {
        id: true,
        nombre: true,
        direccion: true,
        margen: true,
        qr_code: true,
        tenant_id: true,
      },
    });

    if (!cliente) throw new NotFoundException('Cliente no encontrado');
    await this.cacheManager.set(key, cliente, CLIENTE_PUBLIC_TTL);
    return cliente;
  }

  async create(dto: CreateClienteDto, tenantId: string) {
    const baseUrl = process.env.BASE_URL || 'http://localhost';

    const cliente = await this.prisma.cliente.create({
      data: {
        ...dto,
        tenant_id: tenantId,
        margen: dto.margen ?? 0.25,
        qr_code: 'pending',
      },
    });

    const qrUrl = `${baseUrl}/order?client_id=${cliente.id}`;

    return this.prisma.cliente.update({
      where: { id: cliente.id },
      data: { qr_code: qrUrl },
    });
  }

  async update(id: string, dto: UpdateClienteDto) {
    await this.findOne(id);
    const updated = await this.prisma.cliente.update({ where: { id }, data: dto });
    await this.cacheManager.del(this.clientePublicKey(id));
    return updated;
  }

  async remove(id: string) {
    await this.findOne(id);
    const updated = await this.prisma.cliente.update({
      where: { id },
      data: { activo: false },
    });
    await this.cacheManager.del(this.clientePublicKey(id));
    return updated;
  }

  async generarQR(id: string): Promise<{ qr_url: string; qr_image: string }> {
    const cliente = await this.findOne(id);
    const qrImage = await QRCode.toDataURL(cliente.qr_code, {
      width: 300,
      margin: 2,
      color: { dark: '#1a1a1a', light: '#ffffff' },
    });

    return { qr_url: cliente.qr_code, qr_image: qrImage };
  }

  async validarDni(clienteId: string, dni: string) {
    const cliente = await this.prisma.cliente.findFirst({
      where: { id: clienteId, activo: true },
    });
    if (!cliente) throw new NotFoundException('Cliente no encontrado');
    if (cliente.dni !== dni) throw new UnauthorizedException('DNI incorrecto');
    return {
      id:        cliente.id,
      nombre:    cliente.nombre,
      direccion: cliente.direccion,
      margen:    cliente.margen,
      qr_code:   cliente.qr_code,
    };
  }

  async getDeuda(clienteId: string) {
    const pedidosConDeuda = await this.prisma.pedido.findMany({
      where: {
        cliente_id: clienteId,
        deuda: { gt: 0 },
        estado: { notIn: ['cancelado'] },
      },
      select: {
        id:           true,
        total:        true,
        monto_pagado: true,
        deuda:        true,
        estado:       true,
        createdAt:    true,
      },
      take: 100,
      orderBy: { createdAt: 'desc' },
    });

    const totalDeuda = pedidosConDeuda.reduce((sum, p) => sum + p.deuda, 0);

    return {
      total_deuda:     Math.round(totalDeuda * 100) / 100,
      cantidad_deudas: pedidosConDeuda.length,
      pedidos:         pedidosConDeuda,
    };
  }

  async getHistorialPagos(clienteId: string) {
    return this.prisma.pagoCliente.findMany({
      where:   { cliente_id: clienteId },
      take:    50,
      orderBy: { createdAt: 'desc' },
      include: {
        pedido: {
          select: { id: true, total: true, estado: true, createdAt: true },
        },
      },
    });
  }

  calcularPrecio(precioBase: number, margen: number): number {
    return Math.round(precioBase * (1 + margen) * 100) / 100;
  }
}
