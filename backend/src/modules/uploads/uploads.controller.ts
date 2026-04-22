import {
  Controller, Post, UseInterceptors,
  UploadedFile, UseGuards, BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

const ALLOWED_LOGO_MIMES = ['image/jpeg', 'image/png', 'image/webp'];

@Controller('uploads')
export class UploadsController {
  @UseGuards(JwtAuthGuard)
  @Post('imagen')
  @UseInterceptors(FileInterceptor('file'))
  uploadImagen(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('Archivo requerido');
    const baseUrl = process.env.BASE_URL || 'http://localhost';
    return {
      url: `${baseUrl}/uploads/${file.filename}`,
      filename: file.filename,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Post('logo')
  @UseInterceptors(FileInterceptor('file'))
  uploadLogo(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('Archivo requerido');
    if (!ALLOWED_LOGO_MIMES.includes(file.mimetype)) {
      throw new BadRequestException('Solo se permiten imágenes PNG, JPG o WebP');
    }
    if (file.size > 2 * 1024 * 1024) {
      throw new BadRequestException('El logo no puede superar 2MB');
    }
    const baseUrl = process.env.BASE_URL || 'http://localhost';
    return {
      url: `${baseUrl}/uploads/${file.filename}`,
      filename: file.filename,
    };
  }
}
