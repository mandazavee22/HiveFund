import { ApiProperty } from '@nestjs/swagger';

export class BusinessResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  description: string;

  @ApiProperty()
  sector: string;

  @ApiProperty()
  location: string;

  @ApiProperty()
  capitalNeeded: number;

  @ApiProperty()
  repaymentPeriodDays: number;

  @ApiProperty()
  interestRate: number;

  @ApiProperty({ required: false })
  riskScore?: number;

  @ApiProperty()
  status: string;

  @ApiProperty({ required: false })
  fundingProgress?: number;

  @ApiProperty()
  createdAt: Date;
}
