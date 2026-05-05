// ── productos.controller.ts ───────────────────────────────────
import {
  Controller, Get, Post, Patch, Delete,
  Param, Body, UseGuards, Query,
} from '@nestjs/common';
import { ProductosService, CreateProductoDto, UpdateProductoDto } from './productos.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';

@Controller('productos')
export class ProductosController {
  constructor(private productosService: ProductosService) {}

  // Público: catálogo con margen opcional
  @Get('catalogo')
  findCatalogo(
    @Query('margen') margen?: string,
    @Query('tenant_id') tenantId?: string,
  ) {
    return this.productosService.findAllPublic(parseFloat(margen || '0'), tenantId);
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  findAll(@CurrentTenant() tenantId: string) {
    return this.productosService.findAll(tenantId);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.productosService.findOne(id);
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Body() dto: CreateProductoDto, @CurrentTenant() tenantId: string) {
    return this.productosService.create(dto, tenantId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateProductoDto) {
    return this.productosService.update(id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.productosService.remove(id);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id/permanent')
  permanentDelete(@Param('id') id: string) {
    return this.productosService.permanentDelete(id);
  }
}
