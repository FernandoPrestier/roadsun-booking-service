import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import {
  NotificationStatus,
  WorkshopRequestStatus,
} from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AppointmentsWorkerService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(AppointmentsWorkerService.name);
  private intervalRef: NodeJS.Timeout | null = null;
  private isRunning = false;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    this.intervalRef = setInterval(() => {
      void this.processQueues();
    }, 10_000);
  }

  onModuleDestroy() {
    if (this.intervalRef) {
      clearInterval(this.intervalRef);
    }
  }

  async processQueues() {
    if (this.isRunning) return;
    this.isRunning = true;

    try {
      await this.processPendingNotifications();
      await this.processPendingWorkshopRequests();
    } catch (error) {
      this.logger.error('Error ejecutando worker de colas', error);
    } finally {
      this.isRunning = false;
    }
  }

  private async processPendingNotifications() {
    const now = new Date();
    const pending = await this.prisma.notification.findMany({
      where: {
        isActive: true,
        status: NotificationStatus.PENDING,
        attempts: { lt: 5 },
        OR: [{ nextAttemptAt: null }, { nextAttemptAt: { lte: now } }],
      },
      take: 10,
      orderBy: { createdAt: 'asc' },
    });

    for (const item of pending) {
      try {
        // Simulación de envío de recordatorio (sin WhatsApp/SMTP real)
        this.logger.log(
          `[REMINDER SIMULADO] Canal=${item.channel} Cita=${item.appointmentId ?? 'N/A'} Asunto="${item.subject ?? ''}"`,
        );

        await this.prisma.notification.update({
          where: { id: item.id },
          data: {
            status: NotificationStatus.SENT,
            attempts: item.attempts + 1,
            sentAt: new Date(),
            lastError: null,
          },
        });
      } catch (error: any) {
        const nextAttempts = item.attempts + 1;
        await this.prisma.notification.update({
          where: { id: item.id },
          data: {
            status:
              nextAttempts >= 5
                ? NotificationStatus.FAILED
                : NotificationStatus.PENDING,
            attempts: nextAttempts,
            nextAttemptAt: new Date(Date.now() + nextAttempts * 15_000),
            lastError: error?.message ?? 'Error al enviar recordatorio',
          },
        });
      }
    }
  }

  private async simulateExternalWorkshopCall(
    payload: unknown,
  ): Promise<{ workOrderCode: string }> {
    // Simular latencia variable entre 300ms y 1800ms
    const latencyMs = 300 + Math.floor(Math.random() * 1500);
    await new Promise((resolve) => setTimeout(resolve, latencyMs));

    // Simular fallo intermitente (~30% de probabilidad) para probar resiliencia
    if (Math.random() < 0.3) {
      throw new Error(
        'Timeout / 503 Service Unavailable en sistema externo de taller',
      );
    }

    return {
      workOrderCode: `WO-${Date.now().toString().slice(-6)}`,
    };
  }

  private async processPendingWorkshopRequests() {
    const now = new Date();
    const pending = await this.prisma.workshopRequest.findMany({
      where: {
        isActive: true,
        status: WorkshopRequestStatus.PENDING,
        attempts: { lt: 5 },
        OR: [{ nextAttemptAt: null }, { nextAttemptAt: { lte: now } }],
      },
      take: 5,
      orderBy: { createdAt: 'asc' },
    });

    for (const req of pending) {
      const nextAttempts = req.attempts + 1;

      await this.prisma.workshopRequest.update({
        where: { id: req.id },
        data: { status: WorkshopRequestStatus.PROCESSING },
      });

      try {
        const response = await this.simulateExternalWorkshopCall(
          req.requestPayload,
        );

        await this.prisma.workshopRequest.update({
          where: { id: req.id },
          data: {
            status: WorkshopRequestStatus.COMPLETED,
            attempts: nextAttempts,
            processedAt: new Date(),
            responsePayload: response,
            lastError: null,
          },
        });

        this.logger.log(
          `[WORKSHOP OK] Cita=${req.appointmentId} Orden=${response.workOrderCode}`,
        );
      } catch (error: any) {
        const isExhausted = nextAttempts >= 5;
        const backoffMs = nextAttempts * 15_000;

        await this.prisma.workshopRequest.update({
          where: { id: req.id },
          data: {
            status: isExhausted
              ? WorkshopRequestStatus.FAILED
              : WorkshopRequestStatus.PENDING,
            attempts: nextAttempts,
            nextAttemptAt: isExhausted
              ? null
              : new Date(Date.now() + backoffMs),
            lastError: error?.message ?? 'Error en integración de taller',
          },
        });

        this.logger.warn(
          `[WORKSHOP RETRY ${nextAttempts}/5] Cita=${req.appointmentId} Motivo="${error?.message}"`,
        );
      }
    }
  }
}
