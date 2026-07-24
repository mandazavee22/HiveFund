import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private prisma: PrismaClient;
  private pgPool: Pool;

  constructor() {
    const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/hivefund';

    this.pgPool = new Pool({ connectionString });
    const adapter = new PrismaPg(this.pgPool);

    this.prisma = new PrismaClient({
      adapter,
      log: ['warn', 'error'],
    });
  }

  async onModuleInit() {
    await this.prisma.$connect();
  }

  async onModuleDestroy() {
    await this.prisma.$disconnect();
    await this.pgPool.end();
  }

  // Proxy all PrismaClient properties and methods
  get user() { return this.prisma.user; }
  get refreshToken() { return this.prisma.refreshToken; }
  get group() { return this.prisma.group; }
  get groupMember() { return this.prisma.groupMember; }
  get pool() { return this.prisma.pool; }
  get poolTransaction() { return this.prisma.poolTransaction; }
  get contribution() { return this.prisma.contribution; }
  get business() { return this.prisma.business; }
  get investment() { return this.prisma.investment; }
  get investmentReturn() { return this.prisma.investmentReturn; }
  get profitDistribution() { return this.prisma.profitDistribution; }
  get claim() { return this.prisma.claim; }
  get withdrawal() { return this.prisma.withdrawal; }
  get $transaction() { return this.prisma.$transaction.bind(this.prisma); }
  get $connect() { return this.prisma.$connect.bind(this.prisma); }
  get $disconnect() { return this.prisma.$disconnect.bind(this.prisma); }
}
