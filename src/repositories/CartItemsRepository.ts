import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CartItemModel } from '../models/CartItemModel';

@Injectable()
export class CartItemsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByIdAndCart(itemId: string, cartId: string) {
    return this.prisma.item_carrinho.findFirst({
      where: {
        id: itemId,
        carrinho_id: cartId,
      },
    });
  }

  create(data: CartItemModel) {
    return this.prisma.item_carrinho.create({
      data,
    });
  }

  updateQuantity(itemId: string, quantity: number) {
    return this.prisma.item_carrinho.update({
      where: { id: itemId },
      data: {
        quantidade: quantity,
      },
    });
  }

  incrementQuantity(itemId: string, quantity: number) {
    return this.prisma.item_carrinho.update({
      where: { id: itemId },
      data: {
        quantidade: {
          increment: quantity,
        },
      },
    });
  }

  delete(itemId: string) {
    return this.prisma.item_carrinho.delete({
      where: { id: itemId },
    });
  }

  deleteManyByCart(cartId: string) {
    return this.prisma.item_carrinho.deleteMany({
      where: {
        carrinho_id: cartId,
      },
    });
  }
}