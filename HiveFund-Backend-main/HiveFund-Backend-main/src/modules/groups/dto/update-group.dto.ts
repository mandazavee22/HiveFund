import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsNumber,
  Min,
  Max,
  IsInt,
  IsEnum,
} from 'class-validator';
import { Type } from 'class-transformer';
import { GroupStatus } from '@prisma/client';

export class UpdateGroupDto {
  @ApiProperty({
    example: 'Mbare Vendors Mukando',
    description: 'Group name',
    required: false,
  })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({
    example: 'Market vendors savings and investment group',
    description: 'Group description',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    example: 25,
    description: 'Monthly contribution amount in USD',
    required: false,
  })
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  @IsOptional()
  monthlyContribution?: number;

  @ApiProperty({
    example: 1,
    description: 'Day of month for contributions (1-28)',
    required: false,
  })
  @IsInt()
  @Type(() => Number)
  @Min(1)
  @Max(28)
  @IsOptional()
  contributionDay?: number;

  @ApiProperty({
    example: 'ACTIVE',
    description: 'Group status',
    enum: GroupStatus,
    required: false,
  })
  @IsEnum(GroupStatus)
  @IsOptional()
  status?: GroupStatus;
}
