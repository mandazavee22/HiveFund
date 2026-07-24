import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class RecordReturnDto {
  @ApiProperty({ example: 500, description: 'Return amount in USD' })
  @IsNumber()
  @Type(() => Number)
  @Min(0.01)
  amount: number;

  @ApiProperty({ example: 'Partial payment received', required: false })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiProperty({
    example: 'https://example.com/receipt.pdf',
    required: false,
  })
  @IsString()
  @IsOptional()
  receiptUrl?: string;
}
