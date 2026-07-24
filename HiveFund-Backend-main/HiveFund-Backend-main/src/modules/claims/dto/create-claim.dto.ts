import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNumber,
  IsEnum,
  IsOptional,
  IsNotEmpty,
  Min,
  IsArray,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ClaimType } from '@prisma/client';

export class CreateClaimDto {
  @ApiProperty({ example: 'uuid-here', description: 'Group ID' })
  @IsString()
  @IsNotEmpty()
  groupId: string;

  @ApiProperty({ example: 'HEALTH', enum: ClaimType })
  @IsEnum(ClaimType)
  type: ClaimType;

  @ApiProperty({ example: 150, description: 'Claim amount in USD' })
  @IsNumber()
  @Type(() => Number)
  @Min(0.01)
  amount: number;

  @ApiProperty({ example: 'Medical consultation and medication' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({
    example: 'https://example.com/receipt.pdf',
    required: false,
  })
  @IsString()
  @IsOptional()
  receiptUrl?: string;

  @ApiProperty({
    example: ['https://example.com/doc1.pdf'],
    required: false,
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  additionalDocs?: string[];
}
