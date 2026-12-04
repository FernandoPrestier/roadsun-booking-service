import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedUser } from '../auth/interfaces/jwt-payload.interface.js';
import { AppointmentsService } from './appointments.service.js';
import { AppointmentsWorkerService } from './appointments-worker.service.js';
import { CancelAppointmentDto } from './dto/cancel-appointment.dto.js';
import { CreateAppointmentDto } from './dto/create-appointment.dto.js';
import { RescheduleAppointmentDto } from './dto/reschedule-appointment.dto.js';

@ApiTags('Appointments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('appointments')
export class AppointmentsController {
  constructor(
    private readonly appointmentsService: AppointmentsService,
    private readonly workerService: AppointmentsWorkerService,
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Agendar una nueva cita de servicio (solo CUSTOMER)',
  })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateAppointmentDto,
  ) {
    return this.appointmentsService.createForCustomer(user, dto);
  }

  @Get()
  @ApiOperation({
    summary:
      'Listar citas del cliente o de las agencias autorizadas del asesor',
  })
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.appointmentsService.findAllForActor(user);
  }

  @Get(':id')
  @ApiOperation({
    summary:
      'Obtener detalle completo de una cita con historial, recordatorios y estado de taller',
  })
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.appointmentsService.findOneWithHistory(user, id);
  }

  @Patch(':id/approve')
  @ApiOperation({
    summary:
      'Confirmar cita y bloquear franja en taller (solo ADVISOR autorizado)',
  })
  approve(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.appointmentsService.approveByAdvisor(user, id);
  }

  @Patch(':id/reschedule')
  @ApiOperation({
    summary:
      'Reprogramar cita registrando historial inmutable (solo ADVISOR autorizado)',
  })
  reschedule(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RescheduleAppointmentDto,
  ) {
    return this.appointmentsService.rescheduleByAdvisor(user, id, dto);
  }

  @Patch(':id/cancel')
  @ApiOperation({
    summary:
      'Cancelar cita sin eliminación física registrando historial (solo ADVISOR autorizado)',
  })
  cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CancelAppointmentDto,
  ) {
    return this.appointmentsService.cancelByAdvisor(user, id, dto);
  }

  @Post('worker/process-now')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Ejecutar manualmente un ciclo de recordatorios y órdenes de taller',
  })
  async triggerWorker() {
    await this.workerService.processQueues();
    return { ok: true };
  }
}
