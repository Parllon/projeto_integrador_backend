import { Decimal } from '@prisma/client/runtime/library';

export interface ItemRaw {
  id: string;
  carrinho_id: string;
  produto_id: string;
  quantidade: number;
  preco_unitario: Decimal;
  produto: { id: string; nome: string; preco: Decimal };
}