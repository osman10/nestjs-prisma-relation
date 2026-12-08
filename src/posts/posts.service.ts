import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreatePostDto } from './dto/create-post.dto.js';
import { UpdatePostDto } from './dto/update-post.dto.js';

@Injectable()
export class PostsService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly defaultInclude = {
    author: {
      select: {
        id: true,
        email: true,
        name: true,
      },
    },
    tags: {
      orderBy: { name: 'asc' as const },
    },
  };

  async create(dto: CreatePostDto) {
    await this.ensureAuthorExists(dto.authorId);

    const normalizedTags = this.normalizeTags(dto.tags);

    return this.prisma.post.create({
      data: {
        title: dto.title,
        content: dto.content,
        published: dto.published ?? false,
        author: {
          connect: { id: dto.authorId },
        },
        tags: normalizedTags.length
          ? {
              connectOrCreate: normalizedTags.map((name) => ({
                where: { name },
                create: { name },
              })),
            }
          : undefined,
      },
      include: this.defaultInclude,
    });
  }

  async findAll(published?: boolean, authorId?: string) {
    return this.prisma.post.findMany({
      where: {
        ...(published !== undefined ? { published } : {}),
        ...(authorId ? { authorId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: this.defaultInclude,
    });
  }

  async findOne(id: string) {
    const post = await this.prisma.post.findUnique({
      where: { id },
      include: this.defaultInclude,
    });

    if (!post) {
      throw new NotFoundException(`Post with id "${id}" not found`);
    }

    return post;
  }

  async update(id: string, dto: UpdatePostDto) {
    await this.findOne(id);

    if (dto.authorId) {
      await this.ensureAuthorExists(dto.authorId);
    }

    const normalizedTags =
      dto.tags !== undefined ? this.normalizeTags(dto.tags) : undefined;

    return this.prisma.post.update({
      where: { id },
      data: {
        title: dto.title,
        content: dto.content,
        published: dto.published,
        author: dto.authorId
          ? { connect: { id: dto.authorId } }
          : undefined,
        tags:
          normalizedTags !== undefined
            ? {
                set: [],
                connectOrCreate: normalizedTags.map((name) => ({
                  where: { name },
                  create: { name },
                })),
              }
            : undefined,
      },
      include: this.defaultInclude,
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.post.delete({
      where: { id },
      select: { id: true, title: true },
    });
  }

  private normalizeTags(tags?: string[]): string[] {
    if (!tags) return [];
    return [...new Set(tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean))];
  }

  private async ensureAuthorExists(authorId: string) {
    const author = await this.prisma.user.findUnique({
      where: { id: authorId },
      select: { id: true },
    });

    if (!author) {
      throw new NotFoundException(`Author (User) with id "${authorId}" not found`);
    }
  }
}