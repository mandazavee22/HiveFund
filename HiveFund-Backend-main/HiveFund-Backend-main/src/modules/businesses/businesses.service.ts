import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { CreateBusinessDto } from './dto/create-business.dto';
import { UpdateBusinessDto } from './dto/update-business.dto';
import { Business, BusinessStatus, BusinessSector } from '@prisma/client';

@Injectable()
export class BusinessesService {
  constructor(private prisma: PrismaService) {}

  async create(createBusinessDto: CreateBusinessDto): Promise<Business> {
    return this.prisma.business.create({
      data: createBusinessDto,
    });
  }

  async findAll(
    sector?: BusinessSector,
    status?: BusinessStatus,
    minRiskScore?: number,
    maxRiskScore?: number,
    page = 1,
    limit = 20,
  ): Promise<{
    businesses: Business[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const where: any = {};

    if (sector) where.sector = sector;
    if (status) where.status = status;
    if (minRiskScore !== undefined || maxRiskScore !== undefined) {
      where.riskScore = {};
      if (minRiskScore !== undefined) where.riskScore.gte = minRiskScore;
      if (maxRiskScore !== undefined) where.riskScore.lte = maxRiskScore;
    }

    // Exclude blacklisted businesses from public lists
    if (!status) {
      where.status = { not: BusinessStatus.BLACKLISTED };
    }

    const [businesses, total] = await Promise.all([
      this.prisma.business.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.business.count({ where }),
    ]);

    return {
      businesses,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findAvailable(): Promise<Business[]> {
    return this.prisma.business.findMany({
      where: {
        status: BusinessStatus.VERIFIED,
      },
      orderBy: { riskScore: 'asc' },
    });
  }

  async findOne(id: string): Promise<Business> {
    const business = await this.prisma.business.findUnique({
      where: { id },
      include: {
        investments: {
          where: {
            status: { in: ['PENDING', 'ACTIVE'] },
          },
          select: {
            amount: true,
            status: true,
          },
        },
      },
    });

    if (!business) {
      throw new NotFoundException('Business not found');
    }

    // Calculate funding progress
    const totalInvested = business.investments.reduce(
      (sum, inv) => sum + Number(inv.amount),
      0,
    );
    const fundingProgress =
      (totalInvested / Number(business.capitalNeeded)) * 100;

    return {
      ...business,
      fundingProgress: Math.min(fundingProgress, 100),
    } as any;
  }

  async update(
    id: string,
    userId: string,
    updateBusinessDto: UpdateBusinessDto,
  ): Promise<Business> {
    const business = await this.prisma.business.findUnique({
      where: { id },
    });

    if (!business) {
      throw new NotFoundException('Business not found');
    }

    // Check if user is admin (simplified - in production, check user role)
    // For now, we'll allow updates

    return this.prisma.business.update({
      where: { id },
      data: updateBusinessDto,
    });
  }

  async verify(id: string, adminId: string): Promise<Business> {
    // Validate admin role
    const admin = await this.prisma.user.findUnique({
      where: { id: adminId },
    });

    if (!admin || admin.role !== 'PLATFORM_ADMIN') {
      throw new ForbiddenException('Only platform admins can verify businesses');
    }

    return this.prisma.business.update({
      where: { id },
      data: {
        status: BusinessStatus.VERIFIED,
        verifiedBy: adminId,
        verifiedAt: new Date(),
      },
    });
  }
}
