import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { UpdateMessageDto } from './dto/update-message.dto.js';

const messageInclude = {
  sender: {
    select: {
      id: true,
      email: true,
      name: true,
    },
  },
  receiver: {
    select: {
      id: true,
      email: true,
      name: true,
    },
  },
} as const;

@Injectable()
export class MessagesService {
  constructor(private readonly prisma: PrismaService) {}

  private isPrismaErrorCode(err: unknown, code: string): boolean {
    return (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code?: string }).code === code
    );
  }

  async create(dto: CreateMessageDto) {
    if (dto.senderId === dto.receiverId) {
      throw new BadRequestException('senderId and receiverId must be different');
    }

    try {
      return await this.prisma.message.create({
        data: {
          senderId: dto.senderId,
          receiverId: dto.receiverId,
          body: dto.body,
        },
        include: messageInclude,
      });
    } catch (err) {
      if (this.isPrismaErrorCode(err, 'P2003')) {
        throw new BadRequestException(
          'Invalid senderId or receiverId: user does not exist',
        );
      }
      throw err;
    }
  }

  async findAll(filters?: {
    senderId?: string;
    receiverId?: string;
    userA?: string;
    userB?: string;
  }) {
    const conversationWhere =
      filters?.userA && filters?.userB
        ? {
            OR: [
              { senderId: filters.userA, receiverId: filters.userB },
              { senderId: filters.userB, receiverId: filters.userA },
            ],
          }
        : {};

    return this.prisma.message.findMany({
      where: {
        ...conversationWhere,
        ...(filters?.senderId ? { senderId: filters.senderId } : {}),
        ...(filters?.receiverId ? { receiverId: filters.receiverId } : {}),
      },
      orderBy: { createdAt: 'asc' },
      include: messageInclude,
    });
  }

  async findOne(id: string) {
    const message = await this.prisma.message.findUnique({
      where: { id },
      include: messageInclude,
    });

    if (!message) {
      throw new NotFoundException(`Message with id "${id}" not found`);
    }

    return message;
  }

  async update(id: string, dto: UpdateMessageDto) {
    await this.findOne(id);

    return this.prisma.message.update({
      where: { id },
      data: {
        ...(dto.body !== undefined ? { body: dto.body } : {}),
      },
      include: messageInclude,
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.message.delete({
      where: { id },
    });
  }
}