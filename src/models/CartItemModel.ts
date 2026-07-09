import { Decimal } from '@prisma/client/runtime/library';

export class CartItemModel {
  id!: string;
  carrinho_id!: string;
  produto_id!: string;
  quantidade!: number;
  preco_unitario!: number | Decimal;
}