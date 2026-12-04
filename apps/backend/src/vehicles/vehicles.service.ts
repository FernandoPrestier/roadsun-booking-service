import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/interfaces/jwt-payload.interface.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateVehicleDto } from './dto/create-vehicle.dto.js';

@Injectable()
export class VehiclesService {
  constructor(private readonly prisma: PrismaService) {}

  async getCatalog() {
    const [brands, years] = await Promise.all([
      this.prisma.brand.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          models: {
            where: { isActive: true },
            orderBy: { name: 'asc' },
            select: { id: true, name: true },
          },
        },
      }),
      this.prisma.vehicleYear.findMany({
        where: { isActive: true },
        orderBy: { year: 'desc' },
        select: { id: true, year: true },
      }),
    ]);

    return { brands, years };
  }

  async findMyVehicles(user: AuthenticatedUser) {
    if (user.accountType !== 'CUSTOMER') {
      throw new ForbiddenException(
        'Solo los clientes pueden consultar sus vehículos',
      );
    }

    return this.prisma.vehicle.findMany({
      where: { customerId: user.id, isActive: true },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        vin: true,
        licensePlate: true,
        brand: { select: { id: true, name: true } },
        model: { select: { id: true, name: true } },
        year: { select: { id: true, year: true } },
      },
    });
  }

  async createForCustomer(user: AuthenticatedUser, dto: CreateVehicleDto) {
    if (user.accountType !== 'CUSTOMER') {
      throw new ForbiddenException(
        'Solo los clientes pueden registrar vehículos',
      );
    }

    const cleanVin = dto.vin?.trim().toUpperCase() || null;
    const cleanPlate = dto.licensePlate?.trim().toUpperCase() || null;

    if (!cleanVin && !cleanPlate) {
      throw new BadRequestException(
        'Debes proporcionar al menos VIN o placas del vehículo',
      );
    }

    const model = await this.prisma.vehicleModel.findFirst({
      where: { id: dto.modelId, brandId: dto.brandId, isActive: true },
    });

    if (!model) {
      throw new BadRequestException(
        'El modelo no pertenece a la marca seleccionada o está inactivo',
      );
    }

    const year = await this.prisma.vehicleYear.findFirst({
      where: { id: dto.yearId, isActive: true },
    });

    if (!year) {
      throw new BadRequestException('Año de vehículo inválido o inactivo');
    }

    try {
      return await this.prisma.vehicle.create({
        data: {
          customerId: user.id,
          brandId: dto.brandId,
          modelId: dto.modelId,
          yearId: dto.yearId,
          vin: cleanVin,
          licensePlate: cleanPlate,
        },
        select: {
          id: true,
          vin: true,
          licensePlate: true,
          brand: { select: { id: true, name: true } },
          model: { select: { id: true, name: true } },
          year: { select: { id: true, year: true } },
        },
      });
    } catch (error: any) {
      if (error?.code === 'P2002') {
        throw new ConflictException(
          'Ya existe un vehículo registrado con ese VIN o placas',
        );
      }
      throw error;
    }
  }
}
