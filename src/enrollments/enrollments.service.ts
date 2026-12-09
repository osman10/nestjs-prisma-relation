import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateEnrollmentDto } from './dto/create-enrollment.dto.js';
import { UpdateEnrollmentDto } from './dto/update-enrollment.dto.js';

const enrollmentInclude = {
  user: {
    select: {
      id: true,
      email: true,
      name: true,
    },
  },
  course: {
    select: {
      id: true,
      title: true,
    },
  },
} as const;

@Injectable()
export class EnrollmentsService {
  constructor(private readonly prisma: PrismaService) {}

  private isPrismaErrorCode(err: unknown, code: string): boolean {
    return (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code?: string }).code === code
    );
  }

  async create(dto: CreateEnrollmentDto) {
    try {
      return await this.prisma.enrollment.create({
        data: {
          userId: dto.userId,
          courseId: dto.courseId,
          ...(dto.role !== undefined ? { role: dto.role } : {}),
        },
        include: enrollmentInclude,
      });
    } catch (err) {
      if (this.isPrismaErrorCode(err, 'P2002')) {
        throw new ConflictException(
          `User "${dto.userId}" is already enrolled in course "${dto.courseId}"`,
        );
      }
      if (this.isPrismaErrorCode(err, 'P2003')) {
        throw new BadRequestException(
          'Invalid userId or courseId: referenced record does not exist',
        );
      }
      throw err;
    }
  }

  async findAll(filters?: { userId?: string; courseId?: string }) {
    return this.prisma.enrollment.findMany({
      where: {
        ...(filters?.userId ? { userId: filters.userId } : {}),
        ...(filters?.courseId ? { courseId: filters.courseId } : {}),
      },
      orderBy: { enrolledAt: 'desc' },
      include: enrollmentInclude,
    });
  }

  async findOne(userId: string, courseId: string) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: {
        userId_courseId: { userId, courseId },
      },
      include: enrollmentInclude,
    });

    if (!enrollment) {
      throw new NotFoundException(
        `Enrollment not found for user "${userId}" and course "${courseId}"`,
      );
    }

    return enrollment;
  }

  async update(userId: string, courseId: string, dto: UpdateEnrollmentDto) {
    await this.findOne(userId, courseId);

    return this.prisma.enrollment.update({
      where: {
        userId_courseId: { userId, courseId },
      },
      data: {
        ...(dto.role !== undefined ? { role: dto.role } : {}),
      },
      include: enrollmentInclude,
    });
  }

  async remove(userId: string, courseId: string) {
    await this.findOne(userId, courseId);

    return this.prisma.enrollment.delete({
      where: {
        userId_courseId: { userId, courseId },
      },
    });
  }
}