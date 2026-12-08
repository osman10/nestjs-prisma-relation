import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly defaultSelect = {
    id: true,
    email: true,
    name: true,
    createdAt: true,
    managerId: true,
    profile: {
      select: {
        id: true,
        bio: true,
        avatar: true,
      },
    },
  };

  async create(dto: CreateUserDto) {
    if (dto.managerId) {
      await this.ensureUserExists(dto.managerId, 'Manager');
    }

    return this.prisma.user.create({
      data: {
        email: dto.email,
        name: dto.name,
        manager: dto.managerId
          ? { connect: { id: dto.managerId } }
          : undefined,
        profile:
          dto.bio !== undefined || dto.avatar !== undefined
            ? {
                create: {
                  bio: dto.bio,
                  avatar: dto.avatar,
                },
              }
            : undefined,
      },
      select: this.defaultSelect,
    });
  }

  async findAll() {
    return this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: this.defaultSelect,
    });
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        profile: true,
        manager: {
          select: { id: true, email: true, name: true },
        },
        subordinates: {
          select: { id: true, email: true, name: true },
        },
        posts: {
          orderBy: { createdAt: 'desc' },
          include: { tags: true },
        },
        enrollments: {
          include: { course: true },
        },
        _count: {
          select: {
            followers: true,
            following: true,
            sentMessages: true,
            receivedMessages: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException(`User with id "${id}" not found`);
    }

    return user;
  }

  async update(id: string, dto: UpdateUserDto) {
    await this.ensureUserExists(id, 'User');

    if (dto.managerId) {
      if (dto.managerId === id) {
        throw new BadRequestException('A user cannot be their own manager');
      }
      await this.ensureUserExists(dto.managerId, 'Manager');
    }

    const hasProfileUpdate = dto.bio !== undefined || dto.avatar !== undefined;

    return this.prisma.user.update({
      where: { id },
      data: {
        email: dto.email,
        name: dto.name,
        manager:
          dto.managerId !== undefined
            ? dto.managerId
              ? { connect: { id: dto.managerId } }
              : { disconnect: true }
            : undefined,
        profile: hasProfileUpdate
          ? {
              upsert: {
                create: { bio: dto.bio, avatar: dto.avatar },
                update: { bio: dto.bio, avatar: dto.avatar },
              },
            }
          : undefined,
      },
      select: this.defaultSelect,
    });
  }

  async remove(id: string) {
    await this.ensureUserExists(id, 'User');

    return this.prisma.user.delete({
      where: { id },
      select: { id: true, email: true, name: true },
    });
  }

  async follow(followerId: string, targetUserId: string) {
    if (followerId === targetUserId) {
      throw new BadRequestException('A user cannot follow themselves');
    }
    await this.ensureUserExists(followerId, 'User');
    await this.ensureUserExists(targetUserId, 'Target user');

    return this.prisma.user.update({
      where: { id: followerId },
      data: {
        following: {
          connect: { id: targetUserId },
        },
      },
      select: {
        id: true,
        following: {
          where: { id: targetUserId },
          select: { id: true, name: true, email: true },
        },
      },
    });
  }

  async unfollow(followerId: string, targetUserId: string) {
    await this.ensureUserExists(followerId, 'User');
    await this.ensureUserExists(targetUserId, 'Target user');

    return this.prisma.user.update({
      where: { id: followerId },
      data: {
        following: {
          disconnect: { id: targetUserId },
        },
      },
      select: { id: true },
    });
  }

  private async ensureUserExists(id: string, label: string) {
    const exists = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!exists) {
      throw new NotFoundException(`${label} with id "${id}" not found`);
    }
  }
}