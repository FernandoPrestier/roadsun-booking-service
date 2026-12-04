import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service.js';
import { LoginDto } from './dto/login.dto.js';
import type {
  AuthenticatedUser,
  JwtPayload,
} from './interfaces/jwt-payload.interface.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const normalizedEmail = dto.email.trim().toLowerCase();

    if (dto.accountType === 'USER') {
      const user = await this.prisma.user.findUnique({
        where: { email: normalizedEmail },
        include: {
          memberships: {
            where: { isActive: true },
            select: { agencyId: true },
          },
        },
      });

      if (!user || !user.isActive) {
        throw new UnauthorizedException('Credenciales inválidas');
      }

      const isPasswordValid = await bcrypt.compare(
        dto.password,
        user.passwordHash,
      );

      if (!isPasswordValid) {
        throw new UnauthorizedException('Credenciales inválidas');
      }

      const agencyIds = user.memberships.map((m) => m.agencyId);

      const payload: JwtPayload = {
        sub: user.id,
        email: user.email,
        accountType: 'USER',
        agencyIds,
      };

      const profile: AuthenticatedUser = {
        id: user.id,
        email: user.email,
        name: user.name,
        accountType: 'USER',
        agencyIds,
      };

      return {
        accessToken: await this.jwtService.signAsync(payload),
        user: profile,
      };
    }

    const customer = await this.prisma.customer.findUnique({
      where: { email: normalizedEmail },
    });

    if (!customer || !customer.isActive) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      customer.passwordHash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const payload: JwtPayload = {
      sub: customer.id,
      email: customer.email,
      accountType: 'CUSTOMER',
      agencyIds: [],
    };

    const profile: AuthenticatedUser = {
      id: customer.id,
      email: customer.email,
      name: customer.name,
      accountType: 'CUSTOMER',
      agencyIds: [],
    };

    return {
      accessToken: await this.jwtService.signAsync(payload),
      user: profile,
    };
  }
}
