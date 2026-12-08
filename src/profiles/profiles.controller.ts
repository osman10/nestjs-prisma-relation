import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Put,
} from '@nestjs/common';
import { UpsertProfileDto } from './dto/upsert-profile.dto.js';
import { ProfilesService } from './profiles.service.js';

@Controller('users/:userId/profile')
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  @Get()
  findOne(@Param('userId') userId: string) {
    return this.profilesService.findByUserId(userId);
  }

  // Creates the profile if missing, or updates it if it exists
  @Put()
  upsert(@Param('userId') userId: string, @Body() dto: UpsertProfileDto) {
    return this.profilesService.upsert(userId, dto);
  }

  // Updates an existing profile only (returns 404 if profile does not exist)
  @Patch()
  update(@Param('userId') userId: string, @Body() dto: UpsertProfileDto) {
    return this.profilesService.update(userId, dto);
  }

  // Deletes the profile only; leaves the User record intact
  @Delete()
  remove(@Param('userId') userId: string) {
    return this.profilesService.remove(userId);
  }
}