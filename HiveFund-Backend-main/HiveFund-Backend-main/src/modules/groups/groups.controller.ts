import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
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
import { GroupsService } from './groups.service';
import { PoolsService } from './pools.service';
import { MembersService } from './members.service';
import { CreateGroupDto } from './dto/create-group.dto';
import { UpdateGroupDto } from './dto/update-group.dto';
import { AddMemberDto, AcceptInvitationDto } from './dto/add-member.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '@prisma/client';

@ApiTags('Groups')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/groups')
export class GroupsController {
  constructor(
    private readonly groupsService: GroupsService,
    private readonly poolsService: PoolsService,
    private readonly membersService: MembersService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new group' })
  @ApiResponse({ status: 201, description: 'Group created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  async create(
    @CurrentUser() user: User,
    @Body() createGroupDto: CreateGroupDto,
  ) {
    return this.groupsService.create(user.id, createGroupDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all groups where user is a member' })
  @ApiResponse({ status: 200, description: 'List of groups' })
  async findAll(@CurrentUser() user: User) {
    return this.groupsService.findAll(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get group details' })
  @ApiParam({ name: 'id', description: 'Group ID' })
  @ApiResponse({ status: 200, description: 'Group details' })
  @ApiResponse({ status: 403, description: 'Not a member of this group' })
  @ApiResponse({ status: 404, description: 'Group not found' })
  async findOne(@Param('id') id: string, @CurrentUser() user: User) {
    return this.groupsService.findOne(id, user.id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update group details (Admin only)' })
  @ApiParam({ name: 'id', description: 'Group ID' })
  @ApiResponse({ status: 200, description: 'Group updated successfully' })
  @ApiResponse({ status: 403, description: 'Only admins can update group' })
  async update(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() updateGroupDto: UpdateGroupDto,
  ) {
    return this.groupsService.update(id, user.id, updateGroupDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Close group (Admin only)' })
  @ApiParam({ name: 'id', description: 'Group ID' })
  @ApiResponse({ status: 200, description: 'Group closed successfully' })
  @ApiResponse({ status: 403, description: 'Only admins can close group' })
  async remove(@Param('id') id: string, @CurrentUser() user: User) {
    await this.groupsService.remove(id, user.id);
    return { message: 'Group closed successfully' };
  }

  // Pool endpoints
  @Get(':id/pool')
  @ApiOperation({ summary: 'Get pool details for a group' })
  @ApiParam({ name: 'id', description: 'Group ID' })
  @ApiResponse({ status: 200, description: 'Pool details' })
  @ApiResponse({ status: 404, description: 'Pool not found' })
  async getPool(@Param('id') id: string, @CurrentUser() user: User) {
    await this.groupsService.validateGroupMember(id, user.id);
    return this.poolsService.getPoolByGroupId(id);
  }

  @Get(':id/pool/transactions')
  @ApiOperation({ summary: 'Get pool transaction history' })
  @ApiParam({ name: 'id', description: 'Group ID' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'Transaction history' })
  async getPoolTransactions(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Query('page') page = 1,
    @Query('limit') limit = 50,
  ) {
    await this.groupsService.validateGroupMember(id, user.id);
    return this.poolsService.getTransactions(
      id,
      Number(page),
      Number(limit),
    );
  }

  // Member endpoints
  @Post(':id/members')
  @ApiOperation({ summary: 'Invite a member to the group (Admin only)' })
  @ApiParam({ name: 'id', description: 'Group ID' })
  @ApiResponse({ status: 201, description: 'Member invited successfully' })
  @ApiResponse({ status: 403, description: 'Only admins can invite members' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 409, description: 'User already a member' })
  async addMember(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() addMemberDto: AddMemberDto,
  ) {
    await this.groupsService.validateGroupAdmin(id, user.id);
    return this.membersService.addMember(id, user.id, addMemberDto);
  }

  @Get(':id/members')
  @ApiOperation({ summary: 'Get all group members' })
  @ApiParam({ name: 'id', description: 'Group ID' })
  @ApiResponse({ status: 200, description: 'List of members' })
  async getMembers(@Param('id') id: string, @CurrentUser() user: User) {
    await this.groupsService.validateGroupMember(id, user.id);
    return this.membersService.getMembers(id);
  }

  @Put(':id/members/:memberId/accept')
  @ApiOperation({ summary: 'Accept or reject group invitation' })
  @ApiParam({ name: 'id', description: 'Group ID' })
  @ApiParam({ name: 'memberId', description: 'Member ID' })
  @ApiResponse({ status: 200, description: 'Invitation processed' })
  @ApiResponse({ status: 400, description: 'Invalid request' })
  async acceptInvitation(
    @Param('id') id: string,
    @Param('memberId') memberId: string,
    @CurrentUser() user: User,
    @Body() acceptInvitationDto: AcceptInvitationDto,
  ) {
    return this.membersService.acceptInvitation(
      memberId,
      user.id,
      acceptInvitationDto.accept,
    );
  }

  @Delete(':id/members/:memberId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove a member from the group (Admin only)' })
  @ApiParam({ name: 'id', description: 'Group ID' })
  @ApiParam({ name: 'memberId', description: 'Member ID' })
  @ApiResponse({ status: 200, description: 'Member removed successfully' })
  @ApiResponse({ status: 403, description: 'Only admins can remove members' })
  async removeMember(
    @Param('id') id: string,
    @Param('memberId') memberId: string,
    @CurrentUser() user: User,
  ) {
    await this.groupsService.validateGroupAdmin(id, user.id);
    await this.membersService.removeMember(id, memberId, user.id);
    return { message: 'Member removed successfully' };
  }
}
