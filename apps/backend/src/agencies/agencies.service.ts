import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AppointmentStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AgenciesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.agency.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        address: true,
        timezone: true,
        schedules: {
          where: { isActive: true },
          orderBy: { dayOfWeek: 'asc' },
          select: {
            id: true,
            dayOfWeek: true,
            startTime: true,
            endTime: true,
          },
        },
        services: {
          where: { isActive: true },
          select: {
            id: true,
            durationMinutes: true,
            slotIntervalMinutes: true,
            service: {
              select: {
                id: true,
                name: true,
                description: true,
              },
            },
          },
        },
      },
    });
  }

  async findOne(id: string) {
    const agency = await this.prisma.agency.findFirst({
      where: { id, isActive: true },
      select: {
        id: true,
        name: true,
        address: true,
        timezone: true,
        schedules: {
          where: { isActive: true },
          orderBy: { dayOfWeek: 'asc' },
          select: {
            id: true,
            dayOfWeek: true,
            startTime: true,
            endTime: true,
          },
        },
        services: {
          where: { isActive: true },
          select: {
            id: true,
            durationMinutes: true,
            slotIntervalMinutes: true,
            service: {
              select: {
                id: true,
                name: true,
                description: true,
              },
            },
          },
        },
      },
    });

    if (!agency) {
      throw new NotFoundException('Agencia no encontrada');
    }

    return agency;
  }

  async getAvailableSlots(
    agencyId: string,
    dateStr: string,
    agencyServiceId: string,
  ) {
    const agency = await this.prisma.agency.findFirst({
      where: { id: agencyId, isActive: true },
    });

    if (!agency) {
      throw new NotFoundException('Agencia no encontrada');
    }

    const agencyService = await this.prisma.agencyService.findFirst({
      where: { id: agencyServiceId, agencyId, isActive: true },
      include: { service: true },
    });

    if (!agencyService) {
      throw new BadRequestException(
        'El servicio no pertenece a esta agencia o está inactivo',
      );
    }

    const targetDate = new Date(`${dateStr}T00:00:00.000Z`);
    if (Number.isNaN(targetDate.getTime())) {
      throw new BadRequestException('Fecha inválida');
    }

    const dayOfWeek = targetDate.getUTCDay();

    // 1. Verificar excepción de horario para la fecha
    const exception = await this.prisma.agencyScheduleException.findUnique({
      where: {
        agencyId_date: {
          agencyId,
          date: targetDate,
        },
      },
    });

    let openMinutes: number | null = null;
    let closeMinutes: number | null = null;

    if (exception) {
      if (exception.isClosed || !exception.startTime || !exception.endTime) {
        return {
          agencyId,
          date: dateStr,
          serviceName: agencyService.service.name,
          durationMinutes: agencyService.durationMinutes,
          slots: [],
          reason: exception.reason ?? 'Agencia cerrada en esta fecha',
        };
      }
      openMinutes =
        exception.startTime.getUTCHours() * 60 +
        exception.startTime.getUTCMinutes();
      closeMinutes =
        exception.endTime.getUTCHours() * 60 +
        exception.endTime.getUTCMinutes();
    } else {
      const schedule = await this.prisma.agencySchedule.findFirst({
        where: { agencyId, dayOfWeek, isActive: true },
      });

      if (!schedule) {
        return {
          agencyId,
          date: dateStr,
          serviceName: agencyService.service.name,
          durationMinutes: agencyService.durationMinutes,
          slots: [],
          reason: 'Sin horario de atención este día',
        };
      }

      openMinutes =
        schedule.startTime.getUTCHours() * 60 +
        schedule.startTime.getUTCMinutes();
      closeMinutes =
        schedule.endTime.getUTCHours() * 60 + schedule.endTime.getUTCMinutes();
    }

    const dayStartUtc = new Date(targetDate.getTime() + openMinutes * 60_000);
    const dayEndUtc = new Date(targetDate.getTime() + closeMinutes * 60_000);

    // 2. Consultar citas APPROVED que se traslapen con la ventana del día
    const approvedAppointments = await this.prisma.serviceAppointment.findMany({
      where: {
        agencyId,
        status: AppointmentStatus.APPROVED,
        startAt: { lt: dayEndUtc },
        endAt: { gt: dayStartUtc },
      },
      select: {
        startAt: true,
        endAt: true,
      },
    });

    // 3. Generar franjas semiabiertas [slotStart, slotEnd)
    const slots: Array<{ startAt: string; endAt: string; available: boolean }> =
      [];
    const durationMs = agencyService.durationMinutes * 60_000;
    const stepMs = agencyService.slotIntervalMinutes * 60_000;

    for (
      let cursor = dayStartUtc.getTime();
      cursor + durationMs <= dayEndUtc.getTime();
      cursor += stepMs
    ) {
      const slotStart = new Date(cursor);
      const slotEnd = new Date(cursor + durationMs);

      const hasCollision = approvedAppointments.some(
        (appt) =>
          appt.startAt.getTime() < slotEnd.getTime() &&
          appt.endAt.getTime() > slotStart.getTime(),
      );

      slots.push({
        startAt: slotStart.toISOString(),
        endAt: slotEnd.toISOString(),
        available: !hasCollision,
      });
    }

    return {
      agencyId,
      date: dateStr,
      serviceName: agencyService.service.name,
      durationMinutes: agencyService.durationMinutes,
      slots,
    };
  }
}
