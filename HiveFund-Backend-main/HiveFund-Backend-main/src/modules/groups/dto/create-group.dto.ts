import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsNumber,
  Min,
  Max,
  IsInt,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateGroupDto {
  @ApiProperty({
    example: 'Mbare Vendors Mukando',
    description: 'Group name',
  })
  @IsString()
  name: string;

  @ApiProperty({
    example: 'Market vendors savings and investment group',
    description: 'Group description',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    example: 20,
    description: 'Monthly contribution amount in USD',
  })
  @IsNumber()
  @Type(() => Number)
  @Min(1)
  monthlyContribution: number;

  @ApiProperty({
    example: 5,
    description: 'Minimum number of members',
    required: false,
  })
  @IsInt()
  @Type(() => Number)
  @Min(2)
  @IsOptional()
  minimumMembers?: number;

  @ApiProperty({
    example: 50,
    description: 'Maximum number of members',
    required: false,
  })
  @IsInt()
  @Type(() => Number)
  @Max(200)
  @IsOptional()
  maximumMembers?: number;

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
}
