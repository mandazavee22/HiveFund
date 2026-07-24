import { Module } from '@nestjs/common';
import { BusinessesController } from './businesses.controller';
import { BusinessesService } from './businesses.service';
import { PrismaService } from '../../common/prisma.service';

@Module({
  controllers: [BusinessesController],
  providers: [BusinessesService, PrismaService],
  exports: [BusinessesService],
})
export class BusinessesModule {}
