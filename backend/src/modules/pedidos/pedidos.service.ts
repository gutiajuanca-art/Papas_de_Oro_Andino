// ── pedidos.service.ts ────────────────────────────────────────
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  forwardRef,
  Inject,
} from '@nestjs/common';
import {
  IsString, IsArray, IsNumber, IsOptional,
  ValidateNested, IsInt, Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PrismaService } from '../../prisma/prisma.service';
import { EstadoPedido } from '@prisma/client';
import { PedidosGateway } from '../gateway/pedidos.gateway';

export class ItemCarrito {
  @IsString()
  producto_id: string;

  @IsInt()
  @Min(1)
  cantidad: number;
}

export class CreatePedidoDto {
  @IsString()
  cliente_id: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ItemCarrito)
  items: ItemCarrito[];

  @IsOptional()
  @IsString()
  notas?: string;
}

export class UpdateEstadoDto {
  @IsString()
  estado: EstadoPedido;

  @IsOptional()
  @IsNumber()
  tiempo_estimado?: number;

  @IsOptional()
  @IsString()
  notas_admin?: string;
}

export class RegistrarPagoDto {
  @IsNumber()
  @Min(0.01)
  monto: number;

  @IsOptional()
  @IsString()
  concepto?: string;
}

const TRANSICIONES_VALIDAS: Record<EstadoPedido, EstadoPedido[]> = {
  pendiente:   ['aceptado', 'cancelado'],
  aceptado:    ['entregado', 'cancelado'],
  en_proceso:  ['en_camino', 'cancelado'],
  en_camino:   ['pagado'],
  pagado:      ['entregado'],
  entregado:   [],
  cancelado:   [],
};

@Injectable()
export class PedidosService {
  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => PedidosGateway))
    private gateway: PedidosGateway,
  ) {}

  // ── Pedidos del cliente (últimos 5 + activo) ───────────────
  async findByCliente(clienteId: string) {
    const [activo, historial] = await Promise.all([
      this.prisma.pedido.findFirst({
        where: {
          cliente_id: clienteId,
          estado: { notIn: ['entregado', 'cancelado'] },
        },
        include: { items: { include: { producto: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.pedido.findMany({
        where: {
          cliente_id: clienteId,
          estado: { in: ['entregado', 'cancelado'] },
        },
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { items: { include: { producto: true } } },
      }),
    ]);

    return { activo, historial };
  }

  // ── Todos los pedidos (admin) ──────────────────────────────
  async findAll(tenantId: string, estado?: EstadoPedido, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where = {
      tenant_id: tenantId,
      ...(estado ? { estado } : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.pedido.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          cliente: {
            select: {
              id: true, nombre: true, direccion: true,
              lat: true, lng: true, telefono: true,
            },
          },
          items: { include: { producto: true } },
        },
      }),
      this.prisma.pedido.count({ where }),
    ]);

    return { data, total, page, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string) {
    const pedido = await this.prisma.pedido.findUnique({
      where: { id },
      include: {
        cliente: true,
        items: { include: { producto: true } },
      },
    });
    if (!pedido) throw new NotFoundException(`Pedido ${id} no encontrado`);
    return pedido;
  }

  // ── Crear pedido ───────────────────────────────────────────
  async create(dto: CreatePedidoDto) {
    const cliente = await this.prisma.cliente.findUnique({
      where: { id: dto.cliente_id, activo: true },
    });
    if (!cliente) throw new NotFoundException('Cliente no encontrado');

    const productoIds = dto.items.map((i) => i.producto_id);
    const productos = await this.prisma.producto.findMany({
      where: { id: { in: productoIds }, activo: true },
    });

    if (productos.length !== dto.items.length) {
      throw new BadRequestException('Uno o más productos no están disponibles');
    }

    let total = 0;
    const itemsData = dto.items.map((item) => {
      const producto = productos.find((p) => p.id === item.producto_id)!;

      if (producto.stock < item.cantidad) {
        throw new BadRequestException(
          `Stock insuficiente para ${producto.nombre}: disponible ${producto.stock}`,
        );
      }

      const usarMayorista =
        producto.precio_mayorista_base &&
        producto.min_cantidad_mayorista &&
        item.cantidad >= producto.min_cantidad_mayorista;
      const precio_unitario = usarMayorista
        ? producto.precio_mayorista_base!
        : producto.precio_base;
      const subtotal = Math.round(precio_unitario * item.cantidad * 100) / 100;
      total += subtotal;

      return {
        producto_id: item.producto_id,
        cantidad: item.cantidad,
        precio_unitario,
        subtotal,
      };
    });

    total = Math.round(total * 100) / 100;

    const pedido = await this.prisma.$transaction(async (tx) => {
      const nuevoPedido = await tx.pedido.create({
        data: {
          cliente_id:   dto.cliente_id,
          tenant_id:    cliente.tenant_id,
          total,
          monto_pagado: 0,
          deuda:        total,
          notas:        dto.notas,
          items:        { create: itemsData },
        },
        include: {
          cliente: true,
          items: { include: { producto: true } },
        },
      });

      for (const item of dto.items) {
        await tx.producto.update({
          where: { id: item.producto_id },
          data: { stock: { decrement: item.cantidad } },
        });
      }

      return nuevoPedido;
    });

    this.gateway.emitNuevoPedido(pedido);
    return pedido;
  }

  // ── Cambiar estado (admin) ─────────────────────────────────
  async actualizarEstado(id: string, dto: UpdateEstadoDto) {
    const pedido = await this.findOne(id);

    const transicionesPermitidas = TRANSICIONES_VALIDAS[pedido.estado];
    if (!transicionesPermitidas.includes(dto.estado)) {
      throw new BadRequestException(
        `No se puede pasar de "${pedido.estado}" a "${dto.estado}". ` +
        `Transiciones permitidas: ${transicionesPermitidas.join(', ') || 'ninguna'}`,
      );
    }

    const pedidoActualizado = await this.prisma.pedido.update({
      where: { id },
      data: {
        estado: dto.estado,
        tiempo_estimado: dto.tiempo_estimado,
        notas_admin: dto.notas_admin,
      },
      include: {
        cliente: true,
        items: { include: { producto: true } },
      },
    });

    this.gateway.emitPedidoActualizado(pedidoActualizado);
    return pedidoActualizado;
  }

  // ── Registrar pago parcial o total ────────────────────────
  async registrarPago(id: string, dto: RegistrarPagoDto) {
    const pedido = await this.findOne(id);

    if (pedido.estado === 'cancelado') {
      throw new BadRequestException('No se puede registrar un pago en un pedido cancelado');
    }

    const nuevo_monto_pagado = Math.round((pedido.monto_pagado + dto.monto) * 100) / 100;
    const nueva_deuda        = Math.max(0, Math.round((pedido.total - nuevo_monto_pagado) * 100) / 100);

    const ESTADOS_PAGABLES: EstadoPedido[] = ['pendiente', 'aceptado', 'en_proceso', 'en_camino'];
    const nuevoEstado: EstadoPedido =
      nueva_deuda <= 0 && ESTADOS_PAGABLES.includes(pedido.estado)
        ? 'pagado'
        : pedido.estado;

    const pedidoActualizado = await this.prisma.$transaction(async (tx) => {
      await tx.pagoCliente.create({
        data: {
          cliente_id: pedido.cliente_id,
          pedido_id:  pedido.id,
          monto:      dto.monto,
          concepto:   dto.concepto,
        },
      });

      return tx.pedido.update({
        where: { id },
        data: {
          monto_pagado: nuevo_monto_pagado,
          deuda:        nueva_deuda,
          estado:       nuevoEstado,
        },
        include: {
          cliente: true,
          items: { include: { producto: true } },
        },
      });
    });

    this.gateway.emitPedidoActualizado(pedidoActualizado);
    return pedidoActualizado;
  }

  // ── SSE: pedidos en tiempo real ────────────────────────────
  async getPedidosPendientes(tenantId: string) {
    return this.prisma.pedido.findMany({
      where: {
        tenant_id: tenantId,
        estado: { notIn: ['entregado', 'cancelado'] },
      },
      orderBy: { createdAt: 'asc' },
      include: {
        cliente: {
          select: { id: true, nombre: true, direccion: true, lat: true, lng: true },
        },
        items: { include: { producto: true } },
      },
    });
  }
}
