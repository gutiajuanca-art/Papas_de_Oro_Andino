import { Controller, Get, Patch, Body, UseGuards, Req } from '@nestjs/common';
import { TenantsService, UpdateTenantDto } from './tenants.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';

@UseGuards(JwtAuthGuard)
@Controller('tenants')
export class TenantsController {
  constructor(private tenantsService: TenantsService) {}

  // GET /api/tenants/me — config del tenant actual
  @Get('me')
  getMe(@CurrentTenant() tenantId: string) {
    return this.tenantsService.findById(tenantId);
  }

  // PATCH /api/tenants/me — actualizar nombre, logo, tema
  @Patch('me')
  update(@CurrentTenant() tenantId: string, @Body() dto: UpdateTenantDto) {
    return this.tenantsService.update(tenantId, dto);
  }
}
