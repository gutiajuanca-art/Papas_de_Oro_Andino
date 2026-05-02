import {
  Controller, Get, Post, Patch, Param,
  Body, UseGuards, Query,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { PedidosService, CreatePedidoDto, UpdateEstadoDto, RegistrarPagoDto } from './pedidos.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import { EstadoPedido } from '@prisma/client';

@Controller('pedidos')
export class PedidosController {
  constructor(private pedidosService: PedidosService) {}

  // ── PÚBLICO: cliente ve sus pedidos ───────────────────────

  @Get('cliente/:clienteId')
  findByCliente(@Param('clienteId') clienteId: string) {
    return this.pedidosService.findByCliente(clienteId);
  }

  @Throttle({ default: { ttl: 60000, limit: 10 } })
  @Post()
  create(@Body() dto: CreatePedidoDto) {
    return this.pedidosService.create(dto);
  }

  // ── ADMIN ─────────────────────────────────────────────────

  @UseGuards(JwtAuthGuard)
  @Get()
  findAll(
    @CurrentTenant() tenantId: string,
    @Query('estado') estado?: EstadoPedido,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.pedidosService.findAll(tenantId, estado, +page, +limit);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.pedidosService.findOne(id);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/estado')
  actualizarEstado(@Param('id') id: string, @Body() dto: UpdateEstadoDto) {
    return this.pedidosService.actualizarEstado(id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/registrar-pago')
  registrarPago(@Param('id') id: string, @Body() dto: RegistrarPagoDto) {
    return this.pedidosService.registrarPago(id, dto);
  }
}
