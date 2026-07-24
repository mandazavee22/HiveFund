import { ApiProperty } from '@nestjs/swagger';
import { Group, Pool, GroupMember } from '@prisma/client';

export class GroupResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ required: false })
  description?: string;

  @ApiProperty()
  monthlyContribution: number;

  @ApiProperty()
  minimumMembers: number;

  @ApiProperty()
  maximumMembers: number;

  @ApiProperty()
  contributionDay: number;

  @ApiProperty()
  status: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty({ required: false })
  memberCount?: number;

  @ApiProperty({ required: false })
  pool?: Partial<Pool>;

  @ApiProperty({ required: false, type: 'array' })
  members?: Partial<GroupMember>[];
}
