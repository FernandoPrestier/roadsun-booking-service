import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { AgenciesModule } from './agencies/agencies.module.js';
import { VehiclesModule } from './vehicles/vehicles.module.js';
import { AppointmentsModule } from './appointments/appointments.module.js';
@Module({
  imports: [
    PrismaModule,
    AuthModule,
    AgenciesModule,
    VehiclesModule,
    AppointmentsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
