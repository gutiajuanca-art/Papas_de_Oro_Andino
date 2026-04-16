// ── auth.service.ts ───────────────────────────────────────────
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { IsEmail, IsString, MinLength } from 'class-validator';
import { PrismaService } from '../../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(4)
  password: string;
}

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private prisma: PrismaService,
  ) {}

  async login(email: string, password: string, dominio: string): Promise<{ access_token: string }> {
    // Buscar tenant por dominio exacto; si no existe, usar el primer tenant activo.
    // Esto permite que dominios como papas.rodosys.com encuentren el tenant
    // aunque esté registrado con un dominio interno (ej. 'papasdeoro').
    let dominioFinal = dominio;
    if (!dominio || dominio === 'localhost' || dominio === '127.0.0.1') {
      const primer = await this.prisma.tenant.findFirst({ where: { activo: true } });
      dominioFinal = primer?.dominio || 'localhost';
    } else {
      const tenantExacto = await this.prisma.tenant.findFirst({
        where: { dominio, activo: true },
      });
      if (!tenantExacto) {
        const primer = await this.prisma.tenant.findFirst({ where: { activo: true } });
        dominioFinal = primer?.dominio || dominio;
      }
    }

    // Buscar usuario por email dentro del tenant del dominio
    const usuario = await this.prisma.usuario.findFirst({
      where: {
        email,
        activo: true,
        tenant: { dominio: dominioFinal, activo: true },
      },
      include: { tenant: true },
    });

    if (!usuario) throw new UnauthorizedException('Credenciales incorrectas');

    const valid = await bcrypt.compare(password, usuario.password);
    if (!valid) throw new UnauthorizedException('Credenciales incorrectas');

    const payload = {
      sub:       usuario.id,
      tenant_id: usuario.tenant_id,
      rol:       usuario.rol,
      dominio:   usuario.tenant.dominio,
      tema:      usuario.tenant.tema,
      nombre:    usuario.tenant.nombre,
    };

    return { access_token: this.jwtService.sign(payload) };
  }
}
