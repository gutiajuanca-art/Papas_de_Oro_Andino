// ── auth.controller.ts ────────────────────────────────────────
import { Controller, Post, Body, Headers } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { IsEmail, IsString, MinLength } from 'class-validator';
import { AuthService } from './auth.service';

class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(4)
  password: string;
}

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Throttle({ default: { ttl: 60000, limit: 5 } })
  @Post('login')
  login(
    @Body() dto: LoginDto,
    @Headers('x-tenant-domain') dominio: string,
  ) {
    return this.authService.login(dto.email, dto.password, dominio || '');
  }
}
