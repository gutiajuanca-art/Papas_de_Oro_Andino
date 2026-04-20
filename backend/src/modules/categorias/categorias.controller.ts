import {
  Controller, Get, Post, Patch, Delete,
  Param, Body, UseGuards,
} from '@nestjs/common';
import {
  CategoriasService, CreateCategoriaDto, UpdateCategoriaDto,
} from './categorias.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';

@Controller('categorias')
export class CategoriasController {
  constructor(private categoriasService: CategoriasService) {}

  @Get('public')
  findPublic(@CurrentTenant() tenantId?: string) {
    return this.categoriasService.findAllPublic(tenantId);
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  findAll(@CurrentTenant() tenantId: string) {
    return this.categoriasService.findAll(tenantId);
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Body() dto: CreateCategoriaDto, @CurrentTenant() tenantId: string) {
    return this.categoriasService.create(dto, tenantId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateCategoriaDto) {
    return this.categoriasService.update(id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentTenant() tenantId: string) {
    return this.categoriasService.remove(id, tenantId);
  }
}
