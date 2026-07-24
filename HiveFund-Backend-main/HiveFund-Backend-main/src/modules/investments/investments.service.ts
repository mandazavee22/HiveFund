import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { CreateInvestmentDto } from './dto/create-investment.dto';
import { RecordReturnDto } from './dto/record-return.dto';
import { Investment, InvestmentStatus } from '@prisma/client';

@Injectable()
export class InvestmentsService {
  constructor(private prisma: PrismaService) {}

  async create(
    userId: string,
    createInvestmentDto: CreateInvestmentDto,
  ): Promise<Investment> {
    const { groupId, businessId, amount } = createInvestmentDto;

    // Validate user is group admin
    const membership = await this.prisma.groupMember.findFirst({
      where: {
        groupId,
        userId,
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    });

    if (!membership) {
      throw new ForbiddenException('Only group admins can create investments');
    }

    // Get business
    const business = await this.prisma.business.findUnique({
      where: { id: businessId },
    });

    if (!business) {
      throw new NotFoundException('Business not found');
    }

    if (business.status !== 'VERIFIED') {
      throw new BadRequestException('Business must be verified to receive investments');
    }

    // Validate amount
    if (amount > Number(business.capitalNeeded)) {
      throw new BadRequestException('Investment amount exceeds business capital need');
    }

    return this.prisma.$transaction(async (tx) => {
      // Get pool
      const pool = await tx.pool.findUnique({
        where: { groupId },
      });

      if (!pool) {
        throw new NotFoundException('Pool not found');
      }

      // Check available balance
      if (Number(pool.availableBalance) < amount) {
        throw new BadRequestException('Insufficient pool balance');
      }

      // Calculate expected return
      const expectedReturn = amount * (1 + Number(business.interestRate));

      // Calculate expected return date
      const expectedReturnDate = new Date();
      expectedReturnDate.setDate(
        expectedReturnDate.getDate() + business.repaymentPeriodDays,
      );

      // Create investment
      const investment = await tx.investment.create({
        data: {
          groupId,
          businessId,
          amount,
          expectedReturn,
          expectedReturnDate,
          status: InvestmentStatus.ACTIVE,
        },
      });

      // Update pool balances
      await tx.pool.update({
        where: { id: pool.id },
        data: {
          availableBalance: {
            decrement: amount,
          },
          investedAmount: {
            increment: amount,
          },
        },
      });

      // Create pool transaction
      await tx.poolTransaction.create({
        data: {
          poolId: pool.id,
          type: 'INVESTMENT',
          amount,
          balanceBefore: pool.totalBalance,
          balanceAfter: pool.totalBalance,
          description: `Investment in ${business.name}`,
          referenceId: investment.id,
          referenceType: 'Investment',
        },
      });

      return investment;
    });
  }

  async findAll(
    groupId?: string,
    businessId?: string,
    status?: InvestmentStatus,
  ): Promise<Investment[]> {
    const where: any = {};
    if (groupId) where.groupId = groupId;
    if (businessId) where.businessId = businessId;
    if (status) where.status = status;

    return this.prisma.investment.findMany({
      where,
      include: {
        business: {
          select: {
            id: true,
            name: true,
            sector: true,
            interestRate: true,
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

  async findOne(id: string): Promise<Investment> {
    const investment = await this.prisma.investment.findUnique({
      where: { id },
      include: {
        business: true,
        group: true,
        returns: {
          orderBy: { returnDate: 'desc' },
        },
        profitDistributions: {
          include: {
            investment: {
              select: {
                id: true,
              },
            },
          },
        },
      },
    });

    if (!investment) {
      throw new NotFoundException('Investment not found');
    }

    // Calculate ROI
    const roi = investment.actualReturn
      ? ((Number(investment.actualReturn) - Number(investment.amount)) /
          Number(investment.amount)) *
        100
      : 0;

    return { ...investment, roi } as any;
  }

  async recordReturn(
    investmentId: string,
    userId: string,
    recordReturnDto: RecordReturnDto,
  ): Promise<Investment> {
    const { amount, notes, receiptUrl } = recordReturnDto;

    const investment = await this.prisma.investment.findUnique({
      where: { id: investmentId },
      include: {
        group: { include: { pool: true } },
        returns: true,
      },
    });

    if (!investment) {
      throw new NotFoundException('Investment not found');
    }

    if (investment.status !== InvestmentStatus.ACTIVE) {
      throw new BadRequestException('Investment is not active');
    }

    // Validate user is admin or platform admin
    const membership = await this.prisma.groupMember.findFirst({
      where: {
        groupId: investment.groupId,
        userId,
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    });

    const user = await this.prisma.user.findUnique({ where: { id: userId } });

    if (!membership && user?.role !== 'PLATFORM_ADMIN') {
      throw new ForbiddenException('Only group admins can record returns');
    }

    return this.prisma.$transaction(async (tx) => {
      // Create investment return record
      await tx.investmentReturn.create({
        data: {
          investmentId,
          amount,
          notes,
          receiptUrl,
        },
      });

      // Calculate total returns
      const totalReturns =
        investment.returns.reduce(
          (sum, ret) => sum + Number(ret.amount),
          0,
        ) + amount;

      // Update pool
      const pool = await tx.pool.update({
        where: { id: investment.group.pool!.id },
        data: {
          availableBalance: {
            increment: amount,
          },
          investedAmount: {
            decrement: amount,
          },
        },
      });

      // Create pool transaction
      await tx.poolTransaction.create({
        data: {
          poolId: pool.id,
          type: 'INVESTMENT_RETURN',
          amount,
          balanceBefore: Number(pool.totalBalance) - amount,
          balanceAfter: pool.totalBalance,
          description: `Return from investment ${investmentId}`,
          referenceId: investmentId,
          referenceType: 'Investment',
        },
      });

      // Check if investment is fully repaid
      if (totalReturns >= Number(investment.expectedReturn)) {
        await tx.investment.update({
          where: { id: investmentId },
          data: {
            status: InvestmentStatus.COMPLETED,
            actualReturn: totalReturns,
            actualReturnDate: new Date(),
          },
        });

        // Distribute profits
        await this.distributeProfit(tx, investmentId);
      }

      return investment;
    });
  }

  private async distributeProfit(tx: any, investmentId: string): Promise<void> {
    const investment = await tx.investment.findUnique({
      where: { id: investmentId },
      include: {
        group: {
          include: {
            members: {
              where: { status: 'ACTIVE' },
            },
          },
        },
      },
    });

    if (investment.profitDistributed) {
      return;
    }

    const profit = Number(investment.actualReturn) - Number(investment.amount);

    if (profit <= 0) {
      return;
    }

    // Get all member contributions for this group
    const contributions = await tx.contribution.findMany({
      where: {
        groupId: investment.groupId,
        status: 'CONFIRMED',
      },
    });

    // Calculate total contributions
    const totalContributions = contributions.reduce(
      (sum, c) => sum + Number(c.amount),
      0,
    );

    // Group by user
    const userContributions = contributions.reduce((acc, c) => {
      if (!acc[c.userId]) {
        acc[c.userId] = 0;
      }
      acc[c.userId] += Number(c.amount);
      return acc;
    }, {} as Record<string, number>);

    // Create profit distributions
    for (const [userId, userTotal] of Object.entries(userContributions)) {
      const userTotalNum = userTotal as number;
      const percentage = userTotalNum / totalContributions;
      const userProfit = profit * percentage;

      await tx.profitDistribution.create({
        data: {
          investmentId,
          userId,
          amount: userProfit,
          percentage,
        },
      });
    }

    // Mark as distributed
    await tx.investment.update({
      where: { id: investmentId },
      data: {
        profitDistributed: true,
        distributedAt: new Date(),
      },
    });
  }

  async distributeInvestmentProfit(
    investmentId: string,
    userId: string,
  ): Promise<void> {
    const investment = await this.prisma.investment.findUnique({
      where: { id: investmentId },
    });

    if (!investment) {
      throw new NotFoundException('Investment not found');
    }

    if (investment.status !== InvestmentStatus.COMPLETED) {
      throw new BadRequestException('Investment must be completed first');
    }

    // Validate admin
    const membership = await this.prisma.groupMember.findFirst({
      where: {
        groupId: investment.groupId,
        userId,
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    });

    if (!membership) {
      throw new ForbiddenException('Only group admins can distribute profits');
    }

    await this.prisma.$transaction(async (tx) => {
      await this.distributeProfit(tx, investmentId);
    });
  }
}
