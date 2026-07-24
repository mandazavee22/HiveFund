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
import { ClaimsService } from './claims.service';
import { CreateClaimDto } from './dto/create-claim.dto';
import { ReviewClaimDto } from './dto/review-claim.dto';
import { ClaimResponseDto } from './dto/claim-response.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User, ClaimStatus } from '@prisma/client';

@ApiTags('Claims')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/claims')
export class ClaimsController {
  constructor(private readonly claimsService: ClaimsService) {}

  @Post()
  @ApiOperation({ summary: 'Submit a health claim' })
  @ApiResponse({
    status: 201,
    description: 'Claim submitted successfully',
    type: ClaimResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Insufficient pool balance' })
  @ApiResponse({ status: 403, description: 'Not a member of this group' })
  async create(
    @CurrentUser() user: User,
    @Body() createClaimDto: CreateClaimDto,
  ) {
    return this.claimsService.create(user.id, createClaimDto);
  }

  @Get()
  @ApiOperation({ summary: 'List claims with filters' })
  @ApiQuery({ name: 'groupId', required: false })
  @ApiQuery({ name: 'userId', required: false })
  @ApiQuery({ name: 'status', enum: ClaimStatus, required: false })
  @ApiResponse({
    status: 200,
    description: 'List of claims',
    type: [ClaimResponseDto],
  })
  async findAll(
    @Query('groupId') groupId?: string,
    @Query('userId') userId?: string,
    @Query('status') status?: ClaimStatus,
  ) {
    return this.claimsService.findAll(groupId, userId, status);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get claim details' })
  @ApiParam({ name: 'id', description: 'Claim ID' })
  @ApiResponse({
    status: 200,
    description: 'Claim details',
    type: ClaimResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Claim not found' })
  async findOne(@Param('id') id: string) {
    return this.claimsService.findOne(id);
  }

  @Put(':id/review')
  @ApiOperation({ summary: 'Approve or reject claim (Admin only)' })
  @ApiParam({ name: 'id', description: 'Claim ID' })
  @ApiResponse({
    status: 200,
    description: 'Claim reviewed successfully',
    type: ClaimResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Only admins can review claims' })
  @ApiResponse({ status: 404, description: 'Claim not found' })
  async review(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() reviewDto: ReviewClaimDto,
  ) {
    return this.claimsService.approve(id, user.id, reviewDto);
  }
}
