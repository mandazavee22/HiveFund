import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsEmail,
  IsNumber,
  IsInt,
  IsEnum,
  IsOptional,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { BusinessSector } from '@prisma/client';

export class CreateBusinessDto {
  @ApiProperty({ example: 'Mbare Hardware Store' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'Leading hardware supplier in Mbare market' })
  @IsString()
  description: string;

  @ApiProperty({ example: 'HARDWARE', enum: BusinessSector })
  @IsEnum(BusinessSector)
  sector: BusinessSector;

  @ApiProperty({ example: 'Mbare, Harare' })
  @IsString()
  location: string;

  @ApiProperty({ example: '123 Market Road, Mbare', required: false })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiProperty({ example: 'John Mutasa' })
  @IsString()
  ownerName: string;

  @ApiProperty({ example: '+263771234567' })
  @IsString()
  ownerPhone: string;

  @ApiProperty({ example: 'john@hardware.co.zw', required: false })
  @IsEmail()
  @IsOptional()
  ownerEmail?: string;

  @ApiProperty({ example: 5000, description: 'Capital needed in USD' })
  @IsNumber()
  @Type(() => Number)
  @Min(100)
  capitalNeeded: number;

  @ApiProperty({ example: 90, description: 'Repayment period in days' })
  @IsInt()
  @Type(() => Number)
  @Min(7)
  @Max(365)
  repaymentPeriodDays: number;

  @ApiProperty({ example: 0.15, description: 'Interest rate (0.01 to 0.50)' })
  @IsNumber()
  @Type(() => Number)
  @Min(0.01)
  @Max(0.50)
  interestRate: number;

  @ApiProperty({ example: 'https://example.com/reg-doc.pdf', required: false })
  @IsString()
  @IsOptional()
  registrationDoc?: string;

  @ApiProperty({ example: 'https://example.com/id.pdf', required: false })
  @IsString()
  @IsOptional()
  idDocument?: string;

  @ApiProperty({ example: 'https://example.com/proof.pdf', required: false })
  @IsString()
  @IsOptional()
  proofOfAddress?: string;

  @ApiProperty({ example: 5, description: 'Business age in years', required: false })
  @IsInt()
  @Type(() => Number)
  @IsOptional()
  businessAge?: number;
}
