import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { CreateClaimDto } from './dto/create-claim.dto';
import { ReviewClaimDto } from './dto/review-claim.dto';
import { Claim, ClaimStatus } from '@prisma/client';

@Injectable()
export class ClaimsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, createClaimDto: CreateClaimDto): Promise<Claim> {
    const { groupId, amount, ...rest } = createClaimDto;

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

    // Get pool
    const pool = await this.prisma.pool.findUnique({
      where: { groupId },
    });

    if (!pool) {
      throw new NotFoundException('Pool not found');
    }

    // Validate pool has sufficient balance
    if (Number(pool.totalBalance) < amount) {
      throw new BadRequestException('Insufficient pool balance for this claim');
    }

    return this.prisma.$transaction(async (tx) => {
      // Create claim
      const claim = await tx.claim.create({
        data: {
          groupId,
          userId,
          amount,
          ...rest,
        },
      });

      // Reserve funds
      await tx.pool.update({
        where: { id: pool.id },
        data: {
          reservedForClaims: {
            increment: amount,
          },
        },
      });

      return claim;
    });
  }

  async findAll(
    groupId?: string,
    userId?: string,
    status?: ClaimStatus,
  ): Promise<Claim[]> {
    const where: any = {};
    if (groupId) where.groupId = groupId;
    if (userId) where.userId = userId;
    if (status) where.status = status;

    return this.prisma.claim.findMany({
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

  async findOne(id: string): Promise<Claim> {
    const claim = await this.prisma.claim.findUnique({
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

    if (!claim) {
      throw new NotFoundException('Claim not found');
    }

    return claim;
  }

  async approve(
    claimId: string,
    adminId: string,
    reviewDto: ReviewClaimDto,
  ): Promise<Claim> {
    const claim = await this.prisma.claim.findUnique({
      where: { id: claimId },
      include: { group: { include: { pool: true } } },
    });

    if (!claim) {
      throw new NotFoundException('Claim not found');
    }

    // Validate admin
    const membership = await this.prisma.groupMember.findFirst({
      where: {
        groupId: claim.groupId,
        userId: adminId,
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    });

    if (!membership) {
      throw new ForbiddenException('Only group admins can review claims');
    }

    if (claim.status !== ClaimStatus.PENDING) {
      throw new BadRequestException('Claim is not pending');
    }

    if (reviewDto.action === 'APPROVED') {
      return this.prisma.$transaction(async (tx) => {
        // Update claim
        const approved = await tx.claim.update({
          where: { id: claimId },
          data: {
            status: ClaimStatus.DISBURSED,
            reviewedBy: adminId,
            reviewedAt: new Date(),
            disbursedAt: new Date(),
          },
        });

        // Update pool
        const pool = await tx.pool.update({
          where: { id: claim.group.pool!.id },
          data: {
            totalBalance: {
              decrement: claim.amount,
            },
            reservedForClaims: {
              decrement: claim.amount,
            },
          },
        });

        // Create pool transaction
        await tx.poolTransaction.create({
          data: {
            poolId: pool.id,
            type: 'CLAIM_DISBURSEMENT',
            amount: claim.amount,
            balanceBefore: Number(pool.totalBalance) + Number(claim.amount),
            balanceAfter: pool.totalBalance,
            description: `Claim disbursement for ${claim.type} claim`,
            referenceId: claimId,
            referenceType: 'Claim',
          },
        });

        return approved;
      });
    } else {
      return this.prisma.$transaction(async (tx) => {
        // Release reserved funds
        await tx.pool.update({
          where: { id: claim.group.pool!.id },
          data: {
            reservedForClaims: {
              decrement: claim.amount,
            },
          },
        });

        // Update claim
        return tx.claim.update({
          where: { id: claimId },
          data: {
            status: ClaimStatus.REJECTED,
            reviewedBy: adminId,
            reviewedAt: new Date(),
            rejectionReason: reviewDto.rejectionReason,
          },
        });
      });
    }
  }
}
