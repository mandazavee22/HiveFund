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
import { ContributionsService } from './contributions.service';
import { CreateContributionDto } from './dto/create-contribution.dto';
import { ConfirmContributionDto } from './dto/confirm-contribution.dto';
import { ContributionResponseDto, ContributionSummaryDto } from './dto/contribution-response.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '@prisma/client';

@ApiTags('Contributions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/contributions')
export class ContributionsController {
  constructor(private readonly contributionsService: ContributionsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new contribution' })
  @ApiResponse({
    status: 201,
    description: 'Contribution created successfully',
    type: ContributionResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Not a member of this group' })
  @ApiResponse({ status: 409, description: 'Contribution already exists' })
  async create(
    @CurrentUser() user: User,
    @Body() createContributionDto: CreateContributionDto,
  ) {
    return this.contributionsService.create(user.id, createContributionDto);
  }

  @Get('group/:groupId')
  @ApiOperation({ summary: 'Get all contributions for a group' })
  @ApiParam({ name: 'groupId', description: 'Group ID' })
  @ApiResponse({
    status: 200,
    description: 'List of contributions',
    type: [ContributionResponseDto],
  })
  async findAllByGroup(
    @Param('groupId') groupId: string,
    @CurrentUser() user: User,
  ) {
    return this.contributionsService.findAllByGroup(groupId, user.id);
  }

  @Get('user/:userId')
  @ApiOperation({ summary: 'Get contribution history for a user' })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiResponse({
    status: 200,
    description: 'User contribution history',
    type: [ContributionResponseDto],
  })
  async findAllByUser(@Param('userId') userId: string) {
    return this.contributionsService.findAllByUser(userId);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Get contribution summary for current user' })
  @ApiQuery({ name: 'groupId', required: false, description: 'Filter by group' })
  @ApiResponse({
    status: 200,
    description: 'Contribution summary',
    type: ContributionSummaryDto,
  })
  async getSummary(
    @CurrentUser() user: User,
    @Query('groupId') groupId?: string,
  ) {
    return this.contributionsService.getSummary(user.id, groupId);
  }

  @Put(':id/confirm')
  @ApiOperation({ summary: 'Confirm or reject a contribution (Admin only)' })
  @ApiParam({ name: 'id', description: 'Contribution ID' })
  @ApiResponse({
    status: 200,
    description: 'Contribution status updated',
    type: ContributionResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Only admins can confirm contributions' })
  @ApiResponse({ status: 404, description: 'Contribution not found' })
  async confirm(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() confirmDto: ConfirmContributionDto,
  ) {
    return this.contributionsService.confirm(id, user.id, confirmDto);
  }
}
