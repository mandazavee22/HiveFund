import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { WithdrawalsService } from './withdrawals.service';
import { CreateWithdrawalDto } from './dto/create-withdrawal.dto';
import { ReviewWithdrawalDto } from './dto/review-withdrawal.dto';
import { WithdrawalResponseDto } from './dto/withdrawal-response.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User, WithdrawalStatus } from '@prisma/client';

@ApiTags('Withdrawals')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/withdrawals')
export class WithdrawalsController {
  constructor(private readonly withdrawalsService: WithdrawalsService) {}

  @Post()
  @ApiOperation({ summary: 'Request savings withdrawal' })
  @ApiResponse({
    status: 201,
    description: 'Withdrawal request created',
    type: WithdrawalResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid request' })
  @ApiResponse({ status: 403, description: 'Not a member of this group' })
  async create(
    @CurrentUser() user: User,
    @Body() createWithdrawalDto: CreateWithdrawalDto,
  ) {
    return this.withdrawalsService.create(user.id, createWithdrawalDto);
  }

  @Get()
  @ApiOperation({ summary: 'List withdrawals with filters' })
  @ApiQuery({ name: 'groupId', required: false })
  @ApiQuery({ name: 'userId', required: false })
  @ApiQuery({ name: 'status', enum: WithdrawalStatus, required: false })
  @ApiResponse({
    status: 200,
    description: 'List of withdrawals',
    type: [WithdrawalResponseDto],
  })
  async findAll(
    @Query('groupId') groupId?: string,
    @Query('userId') userId?: string,
    @Query('status') status?: WithdrawalStatus,
  ) {
    return this.withdrawalsService.findAll(groupId, userId, status);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get withdrawal details' })
  @ApiParam({ name: 'id', description: 'Withdrawal ID' })
  @ApiResponse({
    status: 200,
    description: 'Withdrawal details',
    type: WithdrawalResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Withdrawal not found' })
  async findOne(@Param('id') id: string) {
    return this.withdrawalsService.findOne(id);
  }

  @Put(':id/review')
  @ApiOperation({ summary: 'Approve or reject withdrawal (Admin only)' })
  @ApiParam({ name: 'id', description: 'Withdrawal ID' })
  @ApiResponse({
    status: 200,
    description: 'Withdrawal reviewed successfully',
    type: WithdrawalResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Only admins can review withdrawals' })
  @ApiResponse({ status: 404, description: 'Withdrawal not found' })
  async review(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() reviewDto: ReviewWithdrawalDto,
  ) {
    return this.withdrawalsService.review(id, user.id, reviewDto);
  }
}
