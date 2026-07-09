import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CartModel } from '../models/CartModel';

@Injectable()
export class CartsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByUserOrSession(userId?: string, sessionId?: string) {
    return this.prisma.carrinho.findFirst({
      where: userId ? { usuario_id: userId } : { session_id: sessionId },
      include: {
        item_carrinho: {
          include: {
            produto: true,
          },
        },
      },
    });
  }

  findById(id: string) {
    return this.prisma.carrinho.findUnique({
      where: { id },
      include: {
        item_carrinho: {
          include: {
            produto: true,
          },
        },
      },
    });
  }

  findByIdOrThrow(id: string) {
    return this.prisma.carrinho.findUniqueOrThrow({
      where: { id },
      include: {
        item_carrinho: {
          include: {
            produto: true,
          },
        },
      },
    });
  }

  create(data: CartModel) {
    return this.prisma.carrinho.create({
      data,
      include: {
        item_carrinho: {
          include: {
            produto: true,
          },
        },
      },
    });
  }

  updateDate(id: string) {
    return this.prisma.carrinho.update({
      where: { id },
      data: {
        data_atualizacao: new Date(),
      },
    });
  }

  delete(id: string) {
    return this.prisma.carrinho.delete({
      where: { id },
    });
  }
}