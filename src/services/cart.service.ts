import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { randomUUID } from 'crypto';
import { AddItemDto } from '../dto/add-item.dto';
import { UpdateItemDto } from '../dto/update-item.dto';
import { MergeCartDto } from '../dto/merge-cart.dto';
import { ProductResponse } from '../interfaces/ProductResponse';
import { CarrinhoRaw } from '../interfaces/CarrinhoRaw';
import { CartsRepository } from '../repositories/CartsRepository';
import { CartItemsRepository } from '../repositories/CartItemsRepository';
import { ProductsRepository } from '../repositories/ProductsRepository';
import { UsersRepository } from '../repositories/UsersRepository';

@Injectable()
export class CartService {
  constructor(
    private readonly cartsRepository: CartsRepository,
    private readonly cartItemsRepository: CartItemsRepository,
    private readonly productsRepository: ProductsRepository,
    private readonly usersRepository: UsersRepository,
    private readonly http: HttpService,
  ) { }

  async getOrCreateCart(userId?: string, sessionId?: string) {
    if (!userId && !sessionId) {
      throw new BadRequestException('userId ou sessionId é obrigatório');
    }

    if (userId) {
      await this.ensureUsuario(userId, userId, `${userId}@shirtstore.internal`);
    }

    let cart = await this.cartsRepository.findByUserOrSession(userId, sessionId);

    if (!cart) {
      cart = await this.cartsRepository.create({
        id: randomUUID(),
        usuario_id: userId ?? null,
        session_id: sessionId ?? null,
        status: 'ATIVO',
      });
    }

    return this.serialize(cart as CarrinhoRaw);
  }

  async addItem(dto: AddItemDto, userId?: string, sessionId?: string) {
    const cartData = await this.getOrCreateCart(userId, sessionId);

    const cart = await this.cartsRepository.findByIdOrThrow(cartData.id);

    const product = await this.fetchProduct(dto.productId);

    await this.productsRepository.upsert({
      id: dto.productId,
      nome: product.name,
      sku: `PROD-${dto.productId}`,
      preco: product.price,
      estoque_disponivel: product.stock,
    });

    const existing = cart.item_carrinho.find(
      (item) => item.produto_id === dto.productId,
    );

    if (existing) {
      await this.cartItemsRepository.updateQuantity(
        existing.id,
        existing.quantidade + dto.quantity,
      );
    } else {
      await this.cartItemsRepository.create({
        id: randomUUID(),
        carrinho_id: cart.id,
        produto_id: dto.productId,
        quantidade: dto.quantity,
        preco_unitario: product.price,
      });
    }

    await this.cartsRepository.updateDate(cart.id);

    const updated = await this.cartsRepository.findByIdOrThrow(cart.id);

    return this.serialize(updated as CarrinhoRaw);
  }

  async updateItem(
    itemId: string,
    dto: UpdateItemDto,
    userId?: string,
    sessionId?: string,
  ) {
    const cartData = await this.getOrCreateCart(userId, sessionId);

    const item = await this.cartItemsRepository.findByIdAndCart(
      itemId,
      cartData.id,
    );

    if (!item) {
      throw new NotFoundException(`Item ${itemId} não encontrado no carrinho`);
    }

    const updated = await this.cartItemsRepository.updateQuantity(
      itemId,
      dto.quantity,
    );

    await this.cartsRepository.updateDate(cartData.id);

    return {
      id: updated.id,
      cartId: updated.carrinho_id,
      productId: updated.produto_id,
      size: '',
      quantity: updated.quantidade,
      priceAtAdd: parseFloat(updated.preco_unitario.toString()),
    };
  }

  async removeItem(itemId: string, userId?: string, sessionId?: string) {
    const cartData = await this.getOrCreateCart(userId, sessionId);

    const item = await this.cartItemsRepository.findByIdAndCart(
      itemId,
      cartData.id,
    );

    if (!item) {
      throw new NotFoundException(`Item ${itemId} não encontrado no carrinho`);
    }

    await this.cartItemsRepository.delete(itemId);

    await this.cartsRepository.updateDate(cartData.id);
  }

  async clearCart(userId: string) {
    const cart = await this.cartsRepository.findByUserOrSession(userId);

    if (cart) {
      await this.cartItemsRepository.deleteManyByCart(cart.id);
      await this.cartsRepository.updateDate(cart.id);
    }
  }

  async mergeCart(dto: MergeCartDto, userId: string) {
    await this.ensureUsuario(userId, userId, `${userId}@shirtstore.internal`);

    const guestCart = await this.cartsRepository.findByUserOrSession(
      undefined,
      dto.sessionId,
    );

    if (!guestCart || guestCart.item_carrinho.length === 0) {
      return this.getOrCreateCart(userId);
    }

    let userCart = await this.cartsRepository.findByUserOrSession(userId);

    if (!userCart) {
      userCart = await this.cartsRepository.create({
        id: randomUUID(),
        usuario_id: userId,
        session_id: null,
        status: 'ATIVO',
      });
    }

    for (const guestItem of guestCart.item_carrinho) {
      const existing = userCart.item_carrinho.find(
        (item) => item.produto_id === guestItem.produto_id,
      );

      if (existing) {
        await this.cartItemsRepository.updateQuantity(
          existing.id,
          existing.quantidade + guestItem.quantidade,
        );
      } else {
        await this.cartItemsRepository.create({
          id: randomUUID(),
          carrinho_id: userCart.id,
          produto_id: guestItem.produto_id,
          quantidade: guestItem.quantidade,
          preco_unitario: guestItem.preco_unitario,
        });
      }
    }

    await this.cartsRepository.delete(guestCart.id);

    const merged = await this.cartsRepository.findByIdOrThrow(userCart.id);

    return this.serialize(merged as CarrinhoRaw);
  }

  private async fetchProduct(productId: string): Promise<ProductResponse> {
    const catalogUrl = process.env.CATALOG_URL ?? 'http://catalog:3010';

    const { data } = await firstValueFrom(
      this.http.get<ProductResponse>(`${catalogUrl}/products/${productId}`),
    );

    return data;
  }

  private async ensureUsuario(id: string, nome: string, email: string) {
    await this.usersRepository.upsert({
      id,
      nome: nome.substring(0, 150),
      email,
    });
  }

  private serialize(cart: CarrinhoRaw) {
    const items = cart.item_carrinho.map((item) => ({
      id: item.id,
      cartId: item.carrinho_id,
      productId: item.produto_id,
      productName: item.produto?.nome ?? '',
      size: '',
      quantity: item.quantidade,
      priceAtAdd: parseFloat(item.preco_unitario.toString()),
    }));

    const total = items.reduce(
      (sum, item) => sum + item.quantity * item.priceAtAdd,
      0,
    );

    return {
      id: cart.id,
      userId: cart.usuario_id,
      items,
      total: parseFloat(total.toFixed(2)),
    };
  }
}