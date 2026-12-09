import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface CreateTagInput {
  name: string;
}

export interface UpdateTagInput {
  name?: string;
}

@Injectable()
export class TagsService {
  constructor(private readonly prisma: PrismaService) {}

  private normalizeName(name: string): string {
    return name.trim().toLowerCase();
  }

  private isPrismaErrorCode(err: unknown, code: string): boolean {
    return (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code?: string }).code === code
    );
  }

  async create(dto: CreateTagInput) {
    const name = this.normalizeName(dto.name);

    try {
      return await this.prisma.tag.create({
        data: { name },
        include: {
          _count: { select: { posts: true } },
        },
      });
    } catch (err) {
      if (this.isPrismaErrorCode(err, 'P2002')) {
        throw new ConflictException(`Tag "${name}" already exists`);
      }
      throw err;
    }
  }

  async findAll() {
    return this.prisma.tag.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { posts: true } },
      },
    });
  }

  async findOne(id: string) {
    const tag = await this.prisma.tag.findUnique({
      where: { id },
      include: {
        posts: true,
        _count: { select: { posts: true } },
      },
    });

    if (!tag) {
      throw new NotFoundException(`Tag with id "${id}" not found`);
    }

    return tag;
  }

  async update(id: string, dto: UpdateTagInput) {
    await this.findOne(id);

    const data: { name?: string } = {};
    if (dto.name !== undefined) {
      data.name = this.normalizeName(dto.name);
    }

    try {
      return await this.prisma.tag.update({
        where: { id },
        data,
        include: {
          _count: { select: { posts: true } },
        },
      });
    } catch (err) {
      if (this.isPrismaErrorCode(err, 'P2002')) {
        throw new ConflictException(`Tag "${data.name}" already exists`);
      }
      throw err;
    }
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.tag.delete({
      where: { id },
    });
  }
}