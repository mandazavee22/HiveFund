import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsEmail, IsNumber, IsInt, IsOptional, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateBusinessDto {
  @ApiProperty({ example: 'Mbare Hardware Store', required: false })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({ example: 'Leading hardware supplier', required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 'Mbare, Harare', required: false })
  @IsString()
  @IsOptional()
  location?: string;

  @ApiProperty({ example: '123 Market Road', required: false })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiProperty({ example: 'John Mutasa', required: false })
  @IsString()
  @IsOptional()
  ownerName?: string;

  @ApiProperty({ example: '+263771234567', required: false })
  @IsString()
  @IsOptional()
  ownerPhone?: string;

  @ApiProperty({ example: 'john@hardware.co.zw', required: false })
  @IsEmail()
  @IsOptional()
  ownerEmail?: string;

  @ApiProperty({ example: 5000, required: false })
  @IsNumber()
  @Type(() => Number)
  @Min(100)
  @IsOptional()
  capitalNeeded?: number;

  @ApiProperty({ example: 90, required: false })
  @IsInt()
  @Type(() => Number)
  @Min(7)
  @Max(365)
  @IsOptional()
  repaymentPeriodDays?: number;

  @ApiProperty({ example: 0.15, required: false })
  @IsNumber()
  @Type(() => Number)
  @Min(0.01)
  @Max(0.50)
  @IsOptional()
  interestRate?: number;
}
