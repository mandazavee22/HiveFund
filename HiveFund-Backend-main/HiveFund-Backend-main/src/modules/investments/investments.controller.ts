import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { InvestmentsService } from './investments.service';
import { CreateInvestmentDto } from './dto/create-investment.dto';
import { RecordReturnDto } from './dto/record-return.dto';
import { InvestmentResponseDto } from './dto/investment-response.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User, InvestmentStatus } from '@prisma/client';

@ApiTags('Investments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/investments')
export class InvestmentsController {
  constructor(private readonly investmentsService: InvestmentsService) {}

  @Post()
  @ApiOperation({ summary: 'Create investment from pool to business (Admin only)' })
  @ApiResponse({
    status: 201,
    description: 'Investment created successfully',
    type: InvestmentResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Insufficient pool balance' })
  @ApiResponse({ status: 403, description: 'Only admins can create investments' })
  async create(
    @CurrentUser() user: User,
    @Body() createInvestmentDto: CreateInvestmentDto,
  ) {
    return this.investmentsService.create(user.id, createInvestmentDto);
  }

  @Get()
  @ApiOperation({ summary: 'List all investments with filters' })
  @ApiQuery({ name: 'groupId', required: false })
  @ApiQuery({ name: 'businessId', required: false })
  @ApiQuery({ name: 'status', enum: InvestmentStatus, required: false })
  @ApiResponse({
    status: 200,
    description: 'List of investments',
    type: [InvestmentResponseDto],
  })
  async findAll(
    @Query('groupId') groupId?: string,
    @Query('businessId') businessId?: string,
    @Query('status') status?: InvestmentStatus,
  ) {
    return this.investmentsService.findAll(groupId, businessId, status);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get investment details' })
  @ApiParam({ name: 'id', description: 'Investment ID' })
  @ApiResponse({
    status: 200,
    description: 'Investment details',
    type: InvestmentResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Investment not found' })
  async findOne(@Param('id') id: string) {
    return this.investmentsService.findOne(id);
  }

  @Put(':id/return')
  @ApiOperation({ summary: 'Record investment return (Admin only)' })
  @ApiParam({ name: 'id', description: 'Investment ID' })
  @ApiResponse({
    status: 200,
    description: 'Return recorded successfully',
    type: InvestmentResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Only admins can record returns' })
  @ApiResponse({ status: 404, description: 'Investment not found' })
  async recordReturn(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() recordReturnDto: RecordReturnDto,
  ) {
    return this.investmentsService.recordReturn(id, user.id, recordReturnDto);
  }

  @Post(':id/distribute-profit')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Distribute investment profit to members (Admin only)' })
  @ApiParam({ name: 'id', description: 'Investment ID' })
  @ApiResponse({ status: 200, description: 'Profit distributed successfully' })
  @ApiResponse({ status: 403, description: 'Only admins can distribute profits' })
  async distributeProfit(@Param('id') id: string, @CurrentUser() user: User) {
    await this.investmentsService.distributeInvestmentProfit(id, user.id);
    return { message: 'Profit distributed successfully' };
  }
}
