// ── pedidos.controller.ts ─────────────────────────────────────
// SSE usa token en query param porque EventSource no permite headers
import {
  Controller, Get, Post, Patch, Param,
  Body, UseGuards, Query, Sse, MessageEvent,
  UnauthorizedException,
} from '@nestjs/common';
import { Observable, interval } from 'rxjs';
import { switchMap, from } from 'rxjs';
import { JwtService } from '@nestjs/jwt';
import { PedidosService, CreatePedidoDto, UpdateEstadoDto } from './pedidos.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import { EstadoPedido } from '@prisma/client';

@Controller('pedidos')
export class PedidosController {
  constructor(
    private pedidosService: PedidosService,
    private jwtService: JwtService,
  ) {}

  // ── PÚBLICO: cliente ve sus pedidos ───────────────────────

  @Get('cliente/:clienteId')
  findByCliente(@Param('clienteId') clienteId: string) {
    return this.pedidosService.findByCliente(clienteId);
  }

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
  ) {
    return this.pedidosService.findAll(tenantId, estado);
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

  // ── SSE: tiempo real para admin ────────────────────────────
  @Sse('stream')
  stream(@Query('token') token: string): Observable<MessageEvent> {
    let payload: any;
    try {
      payload = this.jwtService.verify(token, {
        secret: process.env.JWT_SECRET || 'dev_secret',
      });
    } catch {
      throw new UnauthorizedException('Token SSE inválido');
    }

    const tenantId: string = payload.tenant_id;

    return interval(5000).pipe(
      switchMap(() => from(this.pedidosService.getPedidosPendientes(tenantId))),
      switchMap(async (pedidos) => ({
        data: JSON.stringify({ pedidos, timestamp: new Date().toISOString() }),
        type: 'pedidos',
      })),
    );
  }
}
