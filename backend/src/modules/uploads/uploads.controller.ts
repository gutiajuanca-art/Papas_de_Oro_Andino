import {
  Controller, Post, UseInterceptors,
  UploadedFile, UseGuards,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('uploads')
export class UploadsController {
  @UseGuards(JwtAuthGuard)
  @Post('imagen')
  @UseInterceptors(FileInterceptor('file'))
  uploadImagen(@UploadedFile() file: Express.Multer.File) {
    const baseUrl = process.env.BASE_URL || 'http://localhost';
    return {
      url: `${baseUrl}/uploads/${file.filename}`,
      filename: file.filename,
    };
  }
}
