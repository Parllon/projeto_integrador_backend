export class CartModel {
  id!: string;
  usuario_id?: string | null;
  session_id?: string | null;
  status!: string;
  data_atualizacao?: Date;
}