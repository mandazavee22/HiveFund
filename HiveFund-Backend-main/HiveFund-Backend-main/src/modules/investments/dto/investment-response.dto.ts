import { ApiProperty } from '@nestjs/swagger';

export class InvestmentResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  groupId: string;

  @ApiProperty()
  businessId: string;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  expectedReturn: number;

  @ApiProperty({ required: false })
  actualReturn?: number;

  @ApiProperty()
  startDate: Date;

  @ApiProperty()
  expectedReturnDate: Date;

  @ApiProperty({ required: false })
  actualReturnDate?: Date;

  @ApiProperty()
  status: string;

  @ApiProperty()
  profitDistributed: boolean;

  @ApiProperty({ required: false })
  roi?: number;

  @ApiProperty()
  createdAt: Date;
}
