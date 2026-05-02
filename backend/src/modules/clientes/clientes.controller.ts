// ── clientes.controller.ts ────────────────────────────────────
import {
  Controller, Get, Post, Patch, Delete,
  Param, Body, UseGuards, Query,
} from '@nestjs/common';
import { IsString } from 'class-validator';
import { ClientesService, CreateClienteDto, UpdateClienteDto } from './clientes.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';

class ValidarDniDto {
  @IsString()
  cliente_id: string;

  @IsString()
  dni: string;
}

@Controller('clientes')
export class ClientesController {
  constructor(private clientesService: ClientesService) {}

  // ── PÚBLICO: acceso por QR ─────────────────────────────────

  @Get('public/:id')
  findPublic(@Param('id') id: string) {
    return this.clientesService.findByIdPublic(id);
  }

  @Post('validar-dni')
  validarDni(@Body() dto: ValidarDniDto) {
    return this.clientesService.validarDni(dto.cliente_id, dto.dni);
  }

  // ── ADMIN: requiere JWT ────────────────────────────────────

  @UseGuards(JwtAuthGuard)
  @Get()
  findAll(
    @CurrentTenant() tenantId: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.clientesService.findAll(tenantId, +page, +limit);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.clientesService.findOne(id);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id/qr')
  generarQR(@Param('id') id: string) {
    return this.clientesService.generarQR(id);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id/deuda')
  getDeuda(@Param('id') id: string) {
    return this.clientesService.getDeuda(id);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id/historial-pagos')
  getHistorialPagos(@Param('id') id: string) {
    return this.clientesService.getHistorialPagos(id);
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Body() dto: CreateClienteDto, @CurrentTenant() tenantId: string) {
    return this.clientesService.create(dto, tenantId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateClienteDto) {
    return this.clientesService.update(id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.clientesService.remove(id);
  }
}
