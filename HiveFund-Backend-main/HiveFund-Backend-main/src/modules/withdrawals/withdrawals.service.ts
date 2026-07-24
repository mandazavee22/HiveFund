import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { CreateWithdrawalDto } from './dto/create-withdrawal.dto';
import { ReviewWithdrawalDto } from './dto/review-withdrawal.dto';
import { Withdrawal, WithdrawalStatus } from '@prisma/client';

@Injectable()
export class WithdrawalsService {
  constructor(private prisma: PrismaService) {}

  async create(
    userId: string,
    createWithdrawalDto: CreateWithdrawalDto,
  ): Promise<Withdrawal> {
    const { groupId, requestedAmount } = createWithdrawalDto;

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

    // Calculate total contributed
    const contributions = await this.prisma.contribution.findMany({
      where: {
        groupId,
        userId,
        status: 'CONFIRMED',
      },
    });

    const totalContributed = contributions.reduce(
      (sum, c) => sum + Number(c.amount),
      0,
    );

    if (totalContributed === 0) {
      throw new BadRequestException('No confirmed contributions found');
    }

    // Check 6-month requirement
    if (contributions.length < 6) {
      throw new BadRequestException(
        'You must have contributed for at least 6 months',
      );
    }

    // Calculate withdrawable amount (50% of total contributions)
    const withdrawableAmount = totalContributed * 0.5;

    if (requestedAmount > withdrawableAmount) {
      throw new BadRequestException(
        `Requested amount exceeds withdrawable amount (${withdrawableAmount} USD)`,
      );
    }

    // Create withdrawal request
    return this.prisma.withdrawal.create({
      data: {
        groupId,
        userId,
        totalContributed,
        withdrawableAmount,
        requestedAmount,
      },
    });
  }

  async findAll(
    groupId?: string,
    userId?: string,
    status?: WithdrawalStatus,
  ): Promise<Withdrawal[]> {
    const where: any = {};
    if (groupId) where.groupId = groupId;
    if (userId) where.userId = userId;
    if (status) where.status = status;

    return this.prisma.withdrawal.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
        group: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string): Promise<Withdrawal> {
    const withdrawal = await this.prisma.withdrawal.findUnique({
      where: { id },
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

    if (!withdrawal) {
      throw new NotFoundException('Withdrawal not found');
    }

    return withdrawal;
  }

  async review(
    withdrawalId: string,
    adminId: string,
    reviewDto: ReviewWithdrawalDto,
  ): Promise<Withdrawal> {
    const withdrawal = await this.prisma.withdrawal.findUnique({
      where: { id: withdrawalId },
      include: { group: { include: { pool: true } } },
    });

    if (!withdrawal) {
      throw new NotFoundException('Withdrawal not found');
    }

    // Validate admin
    const membership = await this.prisma.groupMember.findFirst({
      where: {
        groupId: withdrawal.groupId,
        userId: adminId,
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    });

    if (!membership) {
      throw new ForbiddenException('Only group admins can review withdrawals');
    }

    if (withdrawal.status !== WithdrawalStatus.PENDING) {
      throw new BadRequestException('Withdrawal is not pending');
    }

    if (reviewDto.action === 'APPROVED') {
      return this.prisma.$transaction(async (tx) => {
        // Check pool balance
        const pool = withdrawal.group.pool;
        if (!pool || Number(pool.totalBalance) < Number(withdrawal.requestedAmount)) {
          throw new BadRequestException('Insufficient pool balance');
        }

        // Update withdrawal
        const approved = await tx.withdrawal.update({
          where: { id: withdrawalId },
          data: {
            status: WithdrawalStatus.COMPLETED,
            reviewedBy: adminId,
            reviewedAt: new Date(),
            processedAt: new Date(),
          },
        });

        // Update pool
        const updatedPool = await tx.pool.update({
          where: { id: pool.id },
          data: {
            totalBalance: {
              decrement: withdrawal.requestedAmount,
            },
            availableBalance: {
              decrement: withdrawal.requestedAmount,
            },
          },
        });

        // Create pool transaction
        await tx.poolTransaction.create({
          data: {
            poolId: pool.id,
            type: 'WITHDRAWAL',
            amount: withdrawal.requestedAmount,
            balanceBefore: Number(updatedPool.totalBalance) + Number(withdrawal.requestedAmount),
            balanceAfter: updatedPool.totalBalance,
            description: `Withdrawal for user ${withdrawal.userId}`,
            referenceId: withdrawalId,
            referenceType: 'Withdrawal',
          },
        });

        return approved;
      });
    } else {
      return this.prisma.withdrawal.update({
        where: { id: withdrawalId },
        data: {
          status: WithdrawalStatus.REJECTED,
          reviewedBy: adminId,
          reviewedAt: new Date(),
          rejectionReason: reviewDto.rejectionReason,
        },
      });
    }
  }
}
