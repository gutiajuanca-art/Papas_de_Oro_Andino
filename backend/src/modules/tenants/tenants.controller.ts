import { Controller, Get, Patch, Body, UseGuards, Query } from '@nestjs/common';
import { TenantsService, UpdateTenantDto } from './tenants.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';

@Controller('tenants')
export class TenantsController {
  constructor(private tenantsService: TenantsService) {}

  // GET /api/tenants/config/public?tenant_id=... — config pública sin auth
  @Get('config/public')
  getPublicConfig(@Query('tenant_id') tenantId: string) {
    return this.tenantsService.findPublicConfig(tenantId);
  }

  // GET /api/tenants/me — config del tenant actual
  @UseGuards(JwtAuthGuard)
  @Get('me')
  getMe(@CurrentTenant() tenantId: string) {
    return this.tenantsService.findById(tenantId);
  }

  // PATCH /api/tenants/me — actualizar nombre, logo, tema
  @UseGuards(JwtAuthGuard)
  @Patch('me')
  update(@CurrentTenant() tenantId: string, @Body() dto: UpdateTenantDto) {
    return this.tenantsService.update(tenantId, dto);
  }
}
