import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../prisma/prisma.service.js';
import type {
  AuthenticatedUser,
  JwtPayload,
} from '../interfaces/jwt-payload.interface.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly prisma: PrismaService) {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET is not configured');
    }

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    if (payload.accountType === 'USER') {
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        include: {
          memberships: {
            where: { isActive: true },
            select: { agencyId: true },
          },
        },
      });

      if (!user || !user.isActive) {
        throw new UnauthorizedException('Usuario inactivo o no encontrado');
      }

      return {
        id: user.id,
        email: user.email,
        name: user.name,
        accountType: 'USER',
        agencyIds: user.memberships.map((m) => m.agencyId),
      };
    }

    if (payload.accountType === 'CUSTOMER') {
      const customer = await this.prisma.customer.findUnique({
        where: { id: payload.sub },
      });

      if (!customer || !customer.isActive) {
        throw new UnauthorizedException('Cliente inactivo o no encontrado');
      }

      return {
        id: customer.id,
        email: customer.email,
        name: customer.name,
        accountType: 'CUSTOMER',
        agencyIds: [],
      };
    }

    throw new UnauthorizedException('Token inválido');
  }
}
