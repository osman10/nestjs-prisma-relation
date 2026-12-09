import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export const ENROLLMENT_ROLES = ['student', 'instructor', 'ta'] as const;
export type EnrollmentRole = (typeof ENROLLMENT_ROLES)[number];

export class CreateEnrollmentDto {
  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  userId!: string;

  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  courseId!: string;

  @IsOptional()
  @IsString()
  @IsIn(ENROLLMENT_ROLES)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  role?: string;
}