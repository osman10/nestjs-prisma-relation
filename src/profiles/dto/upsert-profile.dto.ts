import { IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';

export class UpsertProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string | null;

  @IsOptional()
  @IsUrl()
  avatar?: string | null;
}