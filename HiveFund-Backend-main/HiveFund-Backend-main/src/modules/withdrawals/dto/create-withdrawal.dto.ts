import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsNotEmpty, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateWithdrawalDto {
  @ApiProperty({ example: 'uuid-here', description: 'Group ID' })
  @IsString()
  @IsNotEmpty()
  groupId: string;

  @ApiProperty({
    example: 100,
    description: 'Requested withdrawal amount in USD',
  })
  @IsNumber()
  @Type(() => Number)
  @Min(0.01)
  requestedAmount: number;
}
