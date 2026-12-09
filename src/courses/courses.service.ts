import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';

@Injectable()
export class CoursesService {
  constructor(private readonly prisma: PrismaService) {}

  private isPrismaErrorCode(err: unknown, code: string): boolean {
    return (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code?: string }).code === code
    );
  }

  async create(dto: CreateCourseDto) {
    try {
      return await this.prisma.course.create({
        data: { title: dto.title },
        include: {
          _count: { select: { enrollments: true } },
        },
      });
    } catch (err) {
      if (this.isPrismaErrorCode(err, 'P2002')) {
        throw new ConflictException(`Course "${dto.title}" already exists`);
      }
      throw err;
    }
  }

  async findAll() {
    return this.prisma.course.findMany({
      orderBy: { title: 'asc' },
      include: {
        _count: { select: { enrollments: true } },
      },
    });
  }

  async findOne(id: string) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: {
        enrollments: {
          orderBy: { enrolledAt: 'desc' },
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
              },
            },
          },
        },
        _count: { select: { enrollments: true } },
      },
    });

    if (!course) {
      throw new NotFoundException(`Course with id "${id}" not found`);
    }

    return course;
  }

  async update(id: string, dto: UpdateCourseDto) {
    await this.findOne(id);

    try {
      return await this.prisma.course.update({
        where: { id },
        data: {
          ...(dto.title !== undefined ? { title: dto.title } : {}),
        },
        include: {
          _count: { select: { enrollments: true } },
        },
      });
    } catch (err) {
      if (this.isPrismaErrorCode(err, 'P2002')) {
        throw new ConflictException(`Course "${dto.title}" already exists`);
      }
      throw err;
    }
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.course.delete({
      where: { id },
    });
  }
}