import { ApiProperty } from '@nestjs/swagger';

export class ContributionResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  groupId: string;

  @ApiProperty()
  userId: string;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  month: number;

  @ApiProperty()
  year: number;

  @ApiProperty({ required: false })
  paymentMethod?: string;

  @ApiProperty({ required: false })
  paymentReference?: string;

  @ApiProperty()
  status: string;

  @ApiProperty({ required: false })
  confirmedAt?: Date;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class ContributionSummaryDto {
  @ApiProperty()
  totalPaid: number;

  @ApiProperty()
  totalPending: number;

  @ApiProperty()
  totalFailed: number;

  @ApiProperty()
  contributionCount: number;
}
