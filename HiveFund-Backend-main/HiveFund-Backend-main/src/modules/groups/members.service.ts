import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { AddMemberDto } from './dto/add-member.dto';
import { GroupMember, MemberStatus } from '@prisma/client';

@Injectable()
export class MembersService {
  constructor(private prisma: PrismaService) {}

  async addMember(
    groupId: string,
    inviterId: string,
    addMemberDto: AddMemberDto,
  ): Promise<GroupMember> {
    const { phone, role = 'MEMBER' } = addMemberDto;

    // Find user by phone
    const user = await this.prisma.user.findUnique({
      where: { phone },
    });

    if (!user) {
      throw new NotFoundException('User with this phone number not found');
    }

    // Check if user is already a member
    const existingMember = await this.prisma.groupMember.findFirst({
      where: {
        groupId,
        userId: user.id,
      },
    });

    if (existingMember) {
      if (existingMember.status === 'ACTIVE') {
        throw new ConflictException('User is already a member of this group');
      } else if (existingMember.status === 'PENDING') {
        throw new ConflictException('User already has a pending invitation');
      }
    }

    // Check group capacity
    const group = await this.prisma.group.findUnique({
      where: { id: groupId },
      include: {
        _count: {
          select: {
            members: {
              where: { status: 'ACTIVE' },
            },
          },
        },
      },
    });

    if (!group) {
      throw new NotFoundException('Group not found');
    }

    if (group._count.members >= group.maximumMembers) {
      throw new BadRequestException('Group has reached maximum capacity');
    }

    // Create member invitation
    const member = await this.prisma.groupMember.create({
      data: {
        groupId,
        userId: user.id,
        role,
        status: 'PENDING',
        invitedBy: inviterId,
      },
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
    });

    return member;
  }

  async acceptInvitation(
    memberId: string,
    userId: string,
    accept: boolean,
  ): Promise<GroupMember> {
    const member = await this.prisma.groupMember.findUnique({
      where: { id: memberId },
    });

    if (!member) {
      throw new NotFoundException('Invitation not found');
    }

    if (member.userId !== userId) {
      throw new BadRequestException('This invitation is not for you');
    }

    if (member.status !== 'PENDING') {
      throw new BadRequestException('This invitation is no longer pending');
    }

    const updatedMember = await this.prisma.groupMember.update({
      where: { id: memberId },
      data: {
        status: accept ? MemberStatus.ACTIVE : MemberStatus.LEFT,
        acceptedAt: accept ? new Date() : null,
        leftAt: !accept ? new Date() : null,
      },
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
        group: true,
      },
    });

    return updatedMember;
  }

  async removeMember(
    groupId: string,
    memberId: string,
    adminId: string,
  ): Promise<void> {
    const member = await this.prisma.groupMember.findUnique({
      where: { id: memberId },
    });

    if (!member || member.groupId !== groupId) {
      throw new NotFoundException('Member not found in this group');
    }

    // Cannot remove group creator
    const group = await this.prisma.group.findUnique({
      where: { id: groupId },
    });

    if (member.userId === group?.creatorId) {
      throw new BadRequestException('Cannot remove group creator');
    }

    await this.prisma.groupMember.update({
      where: { id: memberId },
      data: {
        status: MemberStatus.REMOVED,
        leftAt: new Date(),
      },
    });
  }

  async getMembers(groupId: string): Promise<GroupMember[]> {
    return this.prisma.groupMember.findMany({
      where: {
        groupId,
        status: { in: ['ACTIVE', 'PENDING'] },
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
            email: true,
            profileImage: true,
          },
        },
      },
      orderBy: { joinedAt: 'desc' },
    });
  }
}
