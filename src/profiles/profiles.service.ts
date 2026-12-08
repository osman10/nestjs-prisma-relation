import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { UpsertProfileDto } from './dto/upsert-profile.dto.js';

@Injectable()
export class ProfilesService {
  constructor(private readonly prisma: PrismaService) {}

  async findByUserId(userId: string) {
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException(`Profile for user "${userId}" not found`);
    }

    return profile;
  }

  async upsert(userId: string, dto: UpsertProfileDto) {
    await this.ensureUserExists(userId);

    return this.prisma.profile.upsert({
      where: { userId },
      create: {
        userId,
        bio: dto.bio ?? null,
        avatar: dto.avatar ?? null,
      },
      update: {
        bio: dto.bio,
        avatar: dto.avatar,
      },
    });
  }

  async update(userId: string, dto: UpsertProfileDto) {
    await this.findByUserId(userId);

    return this.prisma.profile.update({
      where: { userId },
      data: {
        bio: dto.bio,
        avatar: dto.avatar,
      },
    });
  }

  async remove(userId: string) {
    await this.findByUserId(userId);

    return this.prisma.profile.delete({
      where: { userId },
    });
  }

  private async ensureUserExists(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException(`User with id "${userId}" not found`);
    }
  }
}