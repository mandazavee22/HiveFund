import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { CreateContributionDto } from './dto/create-contribution.dto';
import { ConfirmContributionDto } from './dto/confirm-contribution.dto';
import { Contribution } from '@prisma/client';

@Injectable()
export class ContributionsService {
  constructor(private prisma: PrismaService) {}

  async create(
    userId: string,
    createContributionDto: CreateContributionDto,
  ): Promise<Contribution> {
    const { groupId, month, year, amount, ...rest } = createContributionDto;

    // Validate user is a member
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

    // Validate year is not in the future
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth() + 1;

    if (year > currentYear || (year === currentYear && month > currentMonth)) {
      throw new BadRequestException('Cannot create contributions for future months');
    }

    // Check for duplicate contribution
    const existing = await this.prisma.contribution.findFirst({
      where: {
        groupId,
        userId,
        month,
        year,
      },
    });

    if (existing) {
      throw new ConflictException(
        'Contribution for this month and year already exists',
      );
    }

    // Create contribution
    const contribution = await this.prisma.contribution.create({
      data: {
        groupId,
        userId,
        amount,
        month,
        year,
        ...rest,
      },
    });

    return contribution;
  }

  async confirm(
    contributionId: string,
    adminId: string,
    confirmDto: ConfirmContributionDto,
  ): Promise<Contribution> {
    const contribution = await this.prisma.contribution.findUnique({
      where: { id: contributionId },
      include: { group: { include: { pool: true } } },
    });

    if (!contribution) {
      throw new NotFoundException('Contribution not found');
    }

    // Validate admin
    const membership = await this.prisma.groupMember.findFirst({
      where: {
        groupId: contribution.groupId,
        userId: adminId,
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    });

    if (!membership) {
      throw new ForbiddenException('Only group admins can confirm contributions');
    }

    if (contribution.status !== 'PENDING') {
      throw new BadRequestException('Contribution is not pending');
    }

    // If confirming, update pool balances in transaction
    if (confirmDto.status === 'CONFIRMED') {
      return this.prisma.$transaction(async (tx) => {
        // Update contribution
        const updated = await tx.contribution.update({
          where: { id: contributionId },
          data: {
            status: 'CONFIRMED',
            confirmedAt: new Date(),
          },
        });

        // Update pool
        const pool = await tx.pool.update({
          where: { id: contribution.group.pool!.id },
          data: {
            totalBalance: {
              increment: contribution.amount,
            },
            availableBalance: {
              increment: contribution.amount,
            },
          },
        });

        // Create pool transaction
        await tx.poolTransaction.create({
          data: {
            poolId: pool.id,
            type: 'CONTRIBUTION',
            amount: contribution.amount,
            balanceBefore: Number(pool.totalBalance) - Number(contribution.amount),
            balanceAfter: pool.totalBalance,
            description: `Contribution from user ${contribution.userId} for ${contribution.month}/${contribution.year}`,
            referenceId: contributionId,
            referenceType: 'Contribution',
          },
        });

        return updated;
      });
    } else {
      // Just mark as failed
      return this.prisma.contribution.update({
        where: { id: contributionId },
        data: { status: 'FAILED' },
      });
    }
  }

  async findAllByGroup(groupId: string, userId: string): Promise<Contribution[]> {
    // Validate user is a member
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

    return this.prisma.contribution.findMany({
      where: { groupId },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
      },
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
    });
  }

  async findAllByUser(userId: string): Promise<Contribution[]> {
    return this.prisma.contribution.findMany({
      where: { userId },
      include: {
        group: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
    });
  }

  async getSummary(
    userId: string,
    groupId?: string,
  ): Promise<{
    totalPaid: number;
    totalPending: number;
    totalFailed: number;
    contributionCount: number;
  }> {
    const where: any = { userId };
    if (groupId) {
      where.groupId = groupId;
    }

    const [confirmed, pending, failed, total] = await Promise.all([
      this.prisma.contribution.aggregate({
        where: { ...where, status: 'CONFIRMED' },
        _sum: { amount: true },
        _count: true,
      }),
      this.prisma.contribution.aggregate({
        where: { ...where, status: 'PENDING' },
        _sum: { amount: true },
      }),
      this.prisma.contribution.aggregate({
        where: { ...where, status: 'FAILED' },
        _sum: { amount: true },
      }),
      this.prisma.contribution.count({ where }),
    ]);

    return {
      totalPaid: Number(confirmed._sum.amount || 0),
      totalPending: Number(pending._sum.amount || 0),
      totalFailed: Number(failed._sum.amount || 0),
      contributionCount: total,
    };
  }
}
