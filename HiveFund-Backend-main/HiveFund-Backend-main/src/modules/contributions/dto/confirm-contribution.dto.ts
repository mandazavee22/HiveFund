import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { ContributionStatus } from '@prisma/client';

export class ConfirmContributionDto {
  @ApiProperty({
    example: 'CONFIRMED',
    description: 'New status for the contribution',
    enum: ['CONFIRMED', 'FAILED'],
  })
  @IsEnum(['CONFIRMED', 'FAILED'])
  status: 'CONFIRMED' | 'FAILED';
}
