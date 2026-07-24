import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNumber,
  IsInt,
  Min,
  Max,
  IsOptional,
  IsNotEmpty,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateContributionDto {
  @ApiProperty({
    example: 'uuid-here',
    description: 'Group ID',
  })
  @IsString()
  @IsNotEmpty()
  groupId: string;

  @ApiProperty({
    example: 20,
    description: 'Contribution amount in USD',
  })
  @IsNumber()
  @Type(() => Number)
  @Min(0.01)
  amount: number;

  @ApiProperty({
    example: 11,
    description: 'Month (1-12)',
  })
  @IsInt()
  @Type(() => Number)
  @Min(1)
  @Max(12)
  month: number;

  @ApiProperty({
    example: 2025,
    description: 'Year',
  })
  @IsInt()
  @Type(() => Number)
  @Min(2020)
  year: number;

  @ApiProperty({
    example: 'EcoCash',
    description: 'Payment method',
    required: false,
  })
  @IsString()
  @IsOptional()
  paymentMethod?: string;

  @ApiProperty({
    example: 'EC123456789',
    description: 'Payment reference',
    required: false,
  })
  @IsString()
  @IsOptional()
  paymentReference?: string;
}
