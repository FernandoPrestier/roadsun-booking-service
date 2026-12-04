import { Module } from '@nestjs/common';
import { AppointmentsController } from './appointments.controller.js';
import { AppointmentsService } from './appointments.service.js';
import { AppointmentsWorkerService } from './appointments-worker.service.js';

@Module({
  controllers: [AppointmentsController],
  providers: [AppointmentsService, AppointmentsWorkerService],
  exports: [AppointmentsService],
})
export class AppointmentsModule {}
