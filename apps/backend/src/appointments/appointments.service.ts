import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/interfaces/jwt-payload.interface.js';
import {
  AppointmentHistoryAction,
  AppointmentStatus,
  NotificationChannel,
  NotificationStatus,
  Prisma,
  WorkshopRequestStatus,
} from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CancelAppointmentDto } from './dto/cancel-appointment.dto.js';
import { CreateAppointmentDto } from './dto/create-appointment.dto.js';
import { RescheduleAppointmentDto } from './dto/reschedule-appointment.dto.js';

@Injectable()
export class AppointmentsService {
  constructor(private readonly prisma: PrismaService) {}

  private isExclusionConflict(error: unknown): boolean {
    if (!error || typeof error !== 'object') return false;
    const err = error as {
      code?: string;
      meta?: { code?: string };
      message?: string;
    };
    return (
      err.code === '23P01' ||
      err.meta?.code === '23P01' ||
      (typeof err.message === 'string' && err.message.includes('23P01'))
    );
  }

  private async validateAgencyWindow(
    tx: Prisma.TransactionClient,
    agencyId: string,
    startAt: Date,
    endAt: Date,
  ): Promise<void> {
    if (
      Number.isNaN(startAt.getTime()) ||
      Number.isNaN(endAt.getTime()) ||
      endAt <= startAt
    ) {
      throw new BadRequestException('Rango de fecha y hora inválido');
    }

    const dateStr = startAt.toISOString().slice(0, 10);
    const targetDate = new Date(`${dateStr}T00:00:00.000Z`);
    const dayOfWeek = targetDate.getUTCDay();

    const exception = await tx.agencyScheduleException.findUnique({
      where: {
        agencyId_date: {
          agencyId,
          date: targetDate,
        },
      },
    });

    let openMinutes: number;
    let closeMinutes: number;

    if (exception) {
      if (exception.isClosed || !exception.startTime || !exception.endTime) {
        throw new BadRequestException(
          exception.reason ??
            'La agencia se encuentra cerrada en la fecha seleccionada',
        );
      }
      openMinutes =
        exception.startTime.getUTCHours() * 60 +
        exception.startTime.getUTCMinutes();
      closeMinutes =
        exception.endTime.getUTCHours() * 60 +
        exception.endTime.getUTCMinutes();
    } else {
      const schedule = await tx.agencySchedule.findFirst({
        where: { agencyId, dayOfWeek, isActive: true },
      });

      if (!schedule) {
        throw new BadRequestException(
          'La agencia no tiene horario de atención ese día',
        );
      }

      openMinutes =
        schedule.startTime.getUTCHours() * 60 +
        schedule.startTime.getUTCMinutes();
      closeMinutes =
        schedule.endTime.getUTCHours() * 60 + schedule.endTime.getUTCMinutes();
    }

    const dayStart = new Date(targetDate.getTime() + openMinutes * 60_000);
    const dayEnd = new Date(targetDate.getTime() + closeMinutes * 60_000);

    if (startAt < dayStart || endAt > dayEnd) {
      throw new BadRequestException(
        'La cita está fuera del horario de atención de la agencia',
      );
    }
  }

  async createForCustomer(user: AuthenticatedUser, dto: CreateAppointmentDto) {
    if (user.accountType !== 'CUSTOMER') {
      throw new ForbiddenException('Solo los clientes pueden agendar citas');
    }

    // Idempotencia: si la clave ya existe para este cliente, retornar la cita creada previamente
    const existingByKey = await this.prisma.serviceAppointment.findUnique({
      where: { idempotencyKey: dto.idempotencyKey },
    });

    if (existingByKey) {
      if (existingByKey.customerId !== user.id) {
        throw new ConflictException(
          'La clave de idempotencia ya fue utilizada',
        );
      }
      return existingByKey;
    }

    const startAt = new Date(dto.startAt);
    if (Number.isNaN(startAt.getTime())) {
      throw new BadRequestException('startAt debe ser una fecha ISO válida');
    }

    return this.prisma.$transaction(async (tx) => {
      const [agency, vehicle, agencyService] = await Promise.all([
        tx.agency.findFirst({ where: { id: dto.agencyId, isActive: true } }),
        tx.vehicle.findFirst({
          where: { id: dto.vehicleId, customerId: user.id, isActive: true },
        }),
        tx.agencyService.findFirst({
          where: {
            id: dto.agencyServiceId,
            agencyId: dto.agencyId,
            isActive: true,
          },
          include: { service: true },
        }),
      ]);

      if (!agency) {
        throw new NotFoundException('Agencia no encontrada o inactiva');
      }
      if (!vehicle) {
        throw new BadRequestException(
          'El vehículo no pertenece al cliente o está inactivo',
        );
      }
      if (!agencyService) {
        throw new BadRequestException(
          'El servicio no está disponible en esta agencia',
        );
      }

      const endAt = new Date(
        startAt.getTime() + agencyService.durationMinutes * 60_000,
      );

      await this.validateAgencyWindow(tx, dto.agencyId, startAt, endAt);

      // Verificar que no exista ya una cita APPROVED bloqueando ese intervalo [startAt, endAt)
      const overlappingApproved = await tx.serviceAppointment.findFirst({
        where: {
          agencyId: dto.agencyId,
          status: AppointmentStatus.APPROVED,
          startAt: { lt: endAt },
          endAt: { gt: startAt },
        },
      });

      if (overlappingApproved) {
        throw new ConflictException(
          'La franja horaria seleccionada ya fue ocupada por otra cita confirmada',
        );
      }

      const appointment = await tx.serviceAppointment.create({
        data: {
          agencyId: dto.agencyId,
          customerId: user.id,
          vehicleId: dto.vehicleId,
          agencyServiceId: dto.agencyServiceId,
          status: AppointmentStatus.PENDING,
          startAt,
          endAt,
          durationMinutes: agencyService.durationMinutes,
          serviceNameSnapshot: agencyService.service.name,
          idempotencyKey: dto.idempotencyKey,
        },
      });

      await tx.appointmentHistory.create({
        data: {
          appointmentId: appointment.id,
          actorCustomerId: user.id,
          actorNameSnapshot: user.name,
          action: AppointmentHistoryAction.CREATED,
          newValues: {
            status: appointment.status,
            startAt: appointment.startAt.toISOString(),
            endAt: appointment.endAt.toISOString(),
            serviceName: appointment.serviceNameSnapshot,
          },
        },
      });

      return appointment;
    });
  }

  async findAllForActor(user: AuthenticatedUser) {
    if (user.accountType === 'CUSTOMER') {
      return this.prisma.serviceAppointment.findMany({
        where: { customerId: user.id },
        orderBy: { startAt: 'desc' },
        include: {
          agency: { select: { id: true, name: true, address: true } },
          vehicle: {
            select: {
              id: true,
              vin: true,
              licensePlate: true,
              brand: { select: { name: true } },
              model: { select: { name: true } },
              year: { select: { year: true } },
            },
          },
        },
      });
    }

    return this.prisma.serviceAppointment.findMany({
      where: {
        agencyId: { in: user.agencyIds },
      },
      orderBy: { startAt: 'asc' },
      include: {
        agency: { select: { id: true, name: true } },
        customer: {
          select: { id: true, name: true, email: true, phone: true },
        },
        vehicle: {
          select: {
            id: true,
            vin: true,
            licensePlate: true,
            brand: { select: { name: true } },
            model: { select: { name: true } },
            year: { select: { year: true } },
          },
        },
      },
    });
  }

  async findOneWithHistory(user: AuthenticatedUser, appointmentId: string) {
    const appointment = await this.prisma.serviceAppointment.findUnique({
      where: { id: appointmentId },
      include: {
        agency: { select: { id: true, name: true, address: true } },
        customer: {
          select: { id: true, name: true, email: true, phone: true },
        },
        vehicle: {
          select: {
            id: true,
            vin: true,
            licensePlate: true,
            brand: { select: { name: true } },
            model: { select: { name: true } },
            year: { select: { year: true } },
          },
        },
        history: {
          orderBy: { createdAt: 'asc' },
        },
        notifications: {
          orderBy: { createdAt: 'desc' },
        },
        workshopRequests: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!appointment) {
      throw new NotFoundException('Cita no encontrada');
    }

    if (user.accountType === 'CUSTOMER' && appointment.customerId !== user.id) {
      throw new ForbiddenException('No tienes acceso a esta cita');
    }

    if (
      user.accountType === 'USER' &&
      !user.agencyIds.includes(appointment.agencyId)
    ) {
      throw new ForbiddenException(
        'No tienes autorización sobre la agencia de esta cita',
      );
    }

    return appointment;
  }

  async approveByAdvisor(user: AuthenticatedUser, appointmentId: string) {
    if (user.accountType !== 'USER') {
      throw new ForbiddenException('Solo un asesor puede confirmar citas');
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const current = await tx.serviceAppointment.findUnique({
          where: { id: appointmentId },
          include: { customer: true, agency: true },
        });

        if (!current) {
          throw new NotFoundException('Cita no encontrada');
        }

        if (!user.agencyIds.includes(current.agencyId)) {
          throw new ForbiddenException(
            'No tienes autorización sobre esta agencia',
          );
        }

        if (
          current.status !== AppointmentStatus.PENDING &&
          current.status !== AppointmentStatus.RESCHEDULED
        ) {
          throw new BadRequestException(
            `No se puede aprobar una cita en estado ${current.status}`,
          );
        }

        await this.validateAgencyWindow(
          tx,
          current.agencyId,
          current.startAt,
          current.endAt,
        );

        const updated = await tx.serviceAppointment.update({
          where: { id: appointmentId },
          data: {
            status: AppointmentStatus.APPROVED,
            advisorId: user.id,
            approvedByUserId: user.id,
          },
        });

        await tx.appointmentHistory.create({
          data: {
            appointmentId: updated.id,
            actorUserId: user.id,
            actorNameSnapshot: user.name,
            action: AppointmentHistoryAction.APPROVED,
            previousValues: { status: current.status },
            newValues: {
              status: AppointmentStatus.APPROVED,
              approvedByUserId: user.id,
            },
          },
        });

        // Encolar recordatorio simulado
        await tx.notification.create({
          data: {
            customerId: current.customerId,
            appointmentId: updated.id,
            channel: NotificationChannel.EMAIL,
            status: NotificationStatus.PENDING,
            subject: `Confirmación de cita - ${current.agency.name}`,
            message: `Tu cita para ${current.serviceNameSnapshot} el ${current.startAt.toISOString()} ha sido confirmada.`,
            nextAttemptAt: new Date(),
          },
        });

        // Encolar solicitud hacia el sistema de taller (tolerante a fallos)
        await tx.workshopRequest.create({
          data: {
            appointmentId: updated.id,
            status: WorkshopRequestStatus.PENDING,
            requestPayload: {
              appointmentId: updated.id,
              agencyId: updated.agencyId,
              vehicleId: updated.vehicleId,
              serviceName: updated.serviceNameSnapshot,
              startAt: updated.startAt.toISOString(),
              endAt: updated.endAt.toISOString(),
            },
            nextAttemptAt: new Date(),
          },
        });

        return updated;
      });
    } catch (error) {
      if (this.isExclusionConflict(error)) {
        throw new ConflictException(
          'Conflicto de concurrencia: el taller ya tiene una cita aprobada en esa franja horaria',
        );
      }
      throw error;
    }
  }

  async rescheduleByAdvisor(
    user: AuthenticatedUser,
    appointmentId: string,
    dto: RescheduleAppointmentDto,
  ) {
    if (user.accountType !== 'USER') {
      throw new ForbiddenException('Solo un asesor puede reprogramar citas');
    }

    const newStartAt = new Date(dto.newStartAt);
    if (Number.isNaN(newStartAt.getTime())) {
      throw new BadRequestException('newStartAt debe ser una fecha ISO válida');
    }

    return this.prisma.$transaction(async (tx) => {
      const current = await tx.serviceAppointment.findUnique({
        where: { id: appointmentId },
      });

      if (!current) {
        throw new NotFoundException('Cita no encontrada');
      }

      if (!user.agencyIds.includes(current.agencyId)) {
        throw new ForbiddenException(
          'No tienes autorización sobre esta agencia',
        );
      }

      if (
        current.status === AppointmentStatus.CANCELLED ||
        current.status === AppointmentStatus.COMPLETED ||
        current.status === AppointmentStatus.REJECTED
      ) {
        throw new BadRequestException(
          `No se puede reprogramar una cita en estado ${current.status}`,
        );
      }

      const newEndAt = new Date(
        newStartAt.getTime() + current.durationMinutes * 60_000,
      );

      await this.validateAgencyWindow(
        tx,
        current.agencyId,
        newStartAt,
        newEndAt,
      );

      const overlappingApproved = await tx.serviceAppointment.findFirst({
        where: {
          id: { not: current.id },
          agencyId: current.agencyId,
          status: AppointmentStatus.APPROVED,
          startAt: { lt: newEndAt },
          endAt: { gt: newStartAt },
        },
      });

      if (overlappingApproved) {
        throw new ConflictException(
          'La nueva franja horaria ya está ocupada por otra cita aprobada',
        );
      }

      const updated = await tx.serviceAppointment.update({
        where: { id: appointmentId },
        data: {
          status: AppointmentStatus.RESCHEDULED,
          advisorId: user.id,
          startAt: newStartAt,
          endAt: newEndAt,
        },
      });

      await tx.appointmentHistory.create({
        data: {
          appointmentId: updated.id,
          actorUserId: user.id,
          actorNameSnapshot: user.name,
          action: AppointmentHistoryAction.RESCHEDULED,
          previousValues: {
            status: current.status,
            startAt: current.startAt.toISOString(),
            endAt: current.endAt.toISOString(),
          },
          newValues: {
            status: updated.status,
            startAt: updated.startAt.toISOString(),
            endAt: updated.endAt.toISOString(),
            reason: dto.reason ?? null,
          },
        },
      });

      return updated;
    });
  }

  async cancelByAdvisor(
    user: AuthenticatedUser,
    appointmentId: string,
    dto: CancelAppointmentDto,
  ) {
    if (user.accountType !== 'USER') {
      throw new ForbiddenException('Solo un asesor puede cancelar citas');
    }

    return this.prisma.$transaction(async (tx) => {
      const current = await tx.serviceAppointment.findUnique({
        where: { id: appointmentId },
      });

      if (!current) {
        throw new NotFoundException('Cita no encontrada');
      }

      if (!user.agencyIds.includes(current.agencyId)) {
        throw new ForbiddenException(
          'No tienes autorización sobre esta agencia',
        );
      }

      if (
        current.status === AppointmentStatus.CANCELLED ||
        current.status === AppointmentStatus.COMPLETED
      ) {
        throw new BadRequestException(
          `La cita ya se encuentra en estado ${current.status}`,
        );
      }

      const updated = await tx.serviceAppointment.update({
        where: { id: appointmentId },
        data: {
          status: AppointmentStatus.CANCELLED,
          advisorId: user.id,
        },
      });

      await tx.appointmentHistory.create({
        data: {
          appointmentId: updated.id,
          actorUserId: user.id,
          actorNameSnapshot: user.name,
          action: AppointmentHistoryAction.CANCELLED,
          previousValues: { status: current.status },
          newValues: {
            status: AppointmentStatus.CANCELLED,
            reason: dto.reason ?? null,
          },
        },
      });

      return updated;
    });
  }
}
