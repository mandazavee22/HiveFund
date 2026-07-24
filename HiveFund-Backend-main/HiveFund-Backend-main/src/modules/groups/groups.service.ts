import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { CreateGroupDto } from './dto/create-group.dto';
import { UpdateGroupDto } from './dto/update-group.dto';
import { Group, GroupStatus } from '@prisma/client';

@Injectable()
export class GroupsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, createGroupDto: CreateGroupDto): Promise<Group> {
    return this.prisma.$transaction(async (tx) => {
      // Create group
      const group = await tx.group.create({
        data: {
          ...createGroupDto,
          creatorId: userId,
        },
      });

      // Add creator as admin member
      await tx.groupMember.create({
        data: {
          groupId: group.id,
          userId,
          role: 'ADMIN',
          status: 'ACTIVE',
          acceptedAt: new Date(),
        },
      });

      // Create pool for the group
      await tx.pool.create({
        data: {
          groupId: group.id,
        },
      });

      return group;
    });
  }

  async findAll(userId: string): Promise<Group[]> {
    const memberships = await this.prisma.groupMember.findMany({
      where: {
        userId,
        status: { in: ['ACTIVE', 'PENDING'] },
      },
      include: {
        group: {
          include: {
            _count: {
              select: { members: true },
            },
          },
        },
      },
    });

    return memberships.map((m) => ({
      ...m.group,
      memberCount: m.group._count.members,
    })) as any;
  }

  async findOne(groupId: string, userId: string): Promise<Group> {
    // Check if user is a member
    const membership = await this.prisma.groupMember.findFirst({
      where: {
        groupId,
        userId,
        status: { in: ['ACTIVE', 'PENDING'] },
      },
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this group');
    }

    const group = await this.prisma.group.findUnique({
      where: { id: groupId },
      include: {
        pool: true,
        members: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                phone: true,
                email: true,
              },
            },
          },
        },
        _count: {
          select: { members: true },
        },
      },
    });

    if (!group) {
      throw new NotFoundException('Group not found');
    }

    return { ...group, memberCount: group._count.members } as any;
  }

  async update(
    groupId: string,
    userId: string,
    updateGroupDto: UpdateGroupDto,
  ): Promise<Group> {
    // Check if user is admin
    await this.validateGroupAdmin(groupId, userId);

    const group = await this.prisma.group.update({
      where: { id: groupId },
      data: updateGroupDto,
    });

    return group;
  }

  async remove(groupId: string, userId: string): Promise<void> {
    // Check if user is admin
    await this.validateGroupAdmin(groupId, userId);

    // Soft delete by setting status to CLOSED
    await this.prisma.group.update({
      where: { id: groupId },
      data: { status: GroupStatus.CLOSED },
    });
  }

  async validateGroupAdmin(groupId: string, userId: string): Promise<void> {
    const membership = await this.prisma.groupMember.findFirst({
      where: {
        groupId,
        userId,
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    });

    if (!membership) {
      throw new ForbiddenException(
        'Only group admins can perform this action',
      );
    }
  }

  async validateGroupMember(groupId: string, userId: string): Promise<void> {
    const membership = await this.prisma.groupMember.findFirst({
      where: {
        groupId,
        userId,
        status: 'ACTIVE',
      },
    });

    if (!membership) {
      throw new ForbiddenException('You are not a member of this group');
    }
  }
}
