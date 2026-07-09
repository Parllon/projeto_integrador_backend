import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ProductModel } from '../models/ProductModel';

@Injectable()
export class ProductsRepository {
  constructor(private readonly prisma: PrismaService) {}

  upsert(data: ProductModel) {
    return this.prisma.produto.upsert({
      where: {
        id: data.id,
      },
      update: {
        nome: data.nome,
        preco: data.preco,
        estoque_disponivel: data.estoque_disponivel,
      },
      create: data,
    });
  }
}