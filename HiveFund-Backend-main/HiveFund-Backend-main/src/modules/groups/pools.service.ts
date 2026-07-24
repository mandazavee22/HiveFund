import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { Pool, PoolTransaction } from '@prisma/client';

@Injectable()
export class PoolsService {
  constructor(private prisma: PrismaService) {}

  async getPoolByGroupId(groupId: string): Promise<Pool> {
    const pool = await this.prisma.pool.findUnique({
      where: { groupId },
    });

    if (!pool) {
      throw new NotFoundException('Pool not found for this group');
    }

    return pool;
  }

  async getTransactions(
    groupId: string,
    page = 1,
    limit = 50,
  ): Promise<{
    transactions: PoolTransaction[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const pool = await this.getPoolByGroupId(groupId);

    const [transactions, total] = await Promise.all([
      this.prisma.poolTransaction.findMany({
        where: { poolId: pool.id },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.poolTransaction.count({
        where: { poolId: pool.id },
      }),
    ]);

    return {
      transactions,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }
}
