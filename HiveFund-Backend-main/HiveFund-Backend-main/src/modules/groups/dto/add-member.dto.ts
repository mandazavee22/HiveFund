import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsEnum, IsOptional } from 'class-validator';
import { MemberRole } from '@prisma/client';

export class AddMemberDto {
  @ApiProperty({
    example: '+263771234567',
    description: 'Phone number of user to invite',
  })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiProperty({
    example: 'MEMBER',
    description: 'Role of the member',
    enum: MemberRole,
    required: false,
  })
  @IsEnum(MemberRole)
  @IsOptional()
  role?: MemberRole;
}

export class AcceptInvitationDto {
  @ApiProperty({
    example: true,
    description: 'Accept or reject invitation',
  })
  accept: boolean;
}
