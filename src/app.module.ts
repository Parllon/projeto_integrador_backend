import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { PrismaModule } from './prisma/prisma.module';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { CartController } from './controllers/cart.controller';
import { CartService } from './services/cart.service';
import { JwtStrategy } from './contexts/jwt.strategy';
import { OptionalJwtStrategy } from './contexts/optional-jwt.strategy';
import { CartsRepository } from './repositories/CartsRepository';
import { CartItemsRepository } from './repositories/CartItemsRepository';
import { ProductsRepository } from './repositories/ProductsRepository';
import { UsersRepository } from './repositories/UsersRepository';

@Module({
  imports: [PrismaModule,
    HttpModule,
    PassportModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: '7d' },
    }),
  ],
  controllers: [CartController],
  providers: [
    CartService,
    JwtStrategy,
    OptionalJwtStrategy,
    CartsRepository,
    CartItemsRepository,
    ProductsRepository,
    UsersRepository,
  ],
  exports: [CartService],
})
export class AppModule { }
