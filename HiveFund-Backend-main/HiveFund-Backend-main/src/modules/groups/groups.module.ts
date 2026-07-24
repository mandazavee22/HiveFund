import { Module } from '@nestjs/common';
import { GroupsController } from './groups.controller';
import { GroupsService } from './groups.service';
import { PoolsService } from './pools.service';
import { MembersService } from './members.service';
import { PrismaService } from '../../common/prisma.service';

@Module({
  controllers: [GroupsController],
  providers: [GroupsService, PoolsService, MembersService, PrismaService],
  exports: [GroupsService, PoolsService, MembersService],
})
export class GroupsModule {}
