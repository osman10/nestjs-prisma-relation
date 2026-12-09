import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { ENROLLMENT_ROLES } from './create-enrollment.dto.js';

export class UpdateEnrollmentDto {
  @IsOptional()
  @IsString()
  @IsIn(ENROLLMENT_ROLES)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  role?: string;
}