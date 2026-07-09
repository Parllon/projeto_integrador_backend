import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UserModel } from '../models/UserModel';

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  upsert(data: UserModel) {
    return this.prisma.usuario.upsert({
      where: {
        id: data.id,
      },
      update: {},
      create: data,
    });
  }
}