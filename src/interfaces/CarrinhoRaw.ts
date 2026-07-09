import { ItemRaw } from "./ItemRaw";

export interface CarrinhoRaw {
  id: string;
  usuario_id: string | null;
  session_id: string | null;
  item_carrinho: ItemRaw[];
}