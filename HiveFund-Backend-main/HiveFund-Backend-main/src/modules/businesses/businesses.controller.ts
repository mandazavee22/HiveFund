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
import { BusinessesService } from './businesses.service';
import { CreateBusinessDto } from './dto/create-business.dto';
import { UpdateBusinessDto } from './dto/update-business.dto';
import { BusinessResponseDto } from './dto/business-response.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User, BusinessSector, BusinessStatus } from '@prisma/client';

@ApiTags('Businesses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/businesses')
export class BusinessesController {
  constructor(private readonly businessesService: BusinessesService) {}

  @Post()
  @ApiOperation({ summary: 'Register a new business' })
  @ApiResponse({
    status: 201,
    description: 'Business registered successfully',
    type: BusinessResponseDto,
  })
  async create(@Body() createBusinessDto: CreateBusinessDto) {
    return this.businessesService.create(createBusinessDto);
  }

  @Get()
  @ApiOperation({ summary: 'List all businesses with filters' })
  @ApiQuery({ name: 'sector', enum: BusinessSector, required: false })
  @ApiQuery({ name: 'status', enum: BusinessStatus, required: false })
  @ApiQuery({ name: 'minRiskScore', type: Number, required: false })
  @ApiQuery({ name: 'maxRiskScore', type: Number, required: false })
  @ApiQuery({ name: 'page', type: Number, required: false })
  @ApiQuery({ name: 'limit', type: Number, required: false })
  @ApiResponse({
    status: 200,
    description: 'List of businesses',
    type: [BusinessResponseDto],
  })
  async findAll(
    @Query('sector') sector?: BusinessSector,
    @Query('status') status?: BusinessStatus,
    @Query('minRiskScore') minRiskScore?: number,
    @Query('maxRiskScore') maxRiskScore?: number,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.businessesService.findAll(
      sector,
      status,
      minRiskScore ? Number(minRiskScore) : undefined,
      maxRiskScore ? Number(maxRiskScore) : undefined,
      page ? Number(page) : 1,
      limit ? Number(limit) : 20,
    );
  }

  @Get('available')
  @ApiOperation({ summary: 'Get verified businesses available for investment' })
  @ApiResponse({
    status: 200,
    description: 'Available businesses',
    type: [BusinessResponseDto],
  })
  async findAvailable() {
    return this.businessesService.findAvailable();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get business details' })
  @ApiParam({ name: 'id', description: 'Business ID' })
  @ApiResponse({
    status: 200,
    description: 'Business details',
    type: BusinessResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Business not found' })
  async findOne(@Param('id') id: string) {
    return this.businessesService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update business details' })
  @ApiParam({ name: 'id', description: 'Business ID' })
  @ApiResponse({
    status: 200,
    description: 'Business updated successfully',
    type: BusinessResponseDto,
  })
  async update(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() updateBusinessDto: UpdateBusinessDto,
  ) {
    return this.businessesService.update(id, user.id, updateBusinessDto);
  }

  @Put(':id/verify')
  @ApiOperation({ summary: 'Verify business (Platform Admin only)' })
  @ApiParam({ name: 'id', description: 'Business ID' })
  @ApiResponse({
    status: 200,
    description: 'Business verified successfully',
    type: BusinessResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Only platform admins can verify' })
  async verify(@Param('id') id: string, @CurrentUser() user: User) {
    return this.businessesService.verify(id, user.id);
  }
}
