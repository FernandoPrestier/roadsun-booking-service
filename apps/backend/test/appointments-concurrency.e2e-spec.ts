import 'dotenv/config';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Appointments Concurrency & Zero-Overbooking (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const createdAppointmentIds: string[] = [];

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    if (createdAppointmentIds.length > 0) {
      await prisma.workshopRequest.deleteMany({
        where: { appointmentId: { in: createdAppointmentIds } },
      });
      await prisma.notification.deleteMany({
        where: { appointmentId: { in: createdAppointmentIds } },
      });
      // Nota: AppointmentHistory tiene trigger inmutable, solo borramos citas si no tienen historial o usamos fecha futura aislada
    }
    await app.close();
  });

  it('prevents overbooking when multiple appointments for the same slot are approved concurrently', async () => {
    // 1. Login de 2 clientes demo y 1 asesor de ROADSUN Tijuana Centro
    const [cust1Login, cust2Login, advisorLogin] = await Promise.all([
      request(app.getHttpServer()).post('/api/auth/login').send({
        email: 'cliente.centro@roadsun.demo',
        password: 'RoadsunDemo2026!',
        accountType: 'CUSTOMER',
      }),
      request(app.getHttpServer()).post('/api/auth/login').send({
        email: 'cliente.rio@roadsun.demo',
        password: 'RoadsunDemo2026!',
        accountType: 'CUSTOMER',
      }),
      request(app.getHttpServer()).post('/api/auth/login').send({
        email: 'centro@roadsun.demo',
        password: 'RoadsunDemo2026!',
        accountType: 'USER',
      }),
    ]);

    expect(cust1Login.status).toBe(200);
    expect(cust2Login.status).toBe(200);
    expect(advisorLogin.status).toBe(200);

    const cust1Token = cust1Login.body.accessToken as string;
    const cust2Token = cust2Login.body.accessToken as string;
    const advisorToken = advisorLogin.body.accessToken as string;

    // 2. Obtener agencia Centro y su primer servicio
    const agenciesRes = await request(app.getHttpServer()).get('/api/agencies');
    expect(agenciesRes.status).toBe(200);

    const centroAgency = agenciesRes.body.find(
      (a: { name: string }) => a.name === 'ROADSUN Tijuana Centro',
    );
    expect(centroAgency).toBeDefined();

    const agencyServiceId = centroAgency.services[0].id as string;

    // 3. Obtener vehículos de ambos clientes
    const [veh1Res, veh2Res] = await Promise.all([
      request(app.getHttpServer())
        .get('/api/vehicles/mine')
        .set('Authorization', `Bearer ${cust1Token}`),
      request(app.getHttpServer())
        .get('/api/vehicles/mine')
        .set('Authorization', `Bearer ${cust2Token}`),
    ]);

    const vehicle1Id = veh1Res.body[0].id as string;
    const vehicle2Id = veh2Res.body[0].id as string;

    // 4. Usar un lunes futuro único (ej. 2027-03-01T16:00:00.000Z = 08:00 horario agencia)
    const runSuffix = Date.now();
    const weekOffset = Math.floor(Date.now() / 1000) % 200;
    const dynamicMonday = new Date(
      Date.UTC(2028, 0, 3 + weekOffset * 7, 16, 0, 0),
    );
    const slotStartAt = dynamicMonday.toISOString();

    // 5. Ambos clientes reservan la misma franja simultáneamente (ambas entran en PENDING)
    const [create1, create2] = await Promise.all([
      request(app.getHttpServer())
        .post('/api/appointments')
        .set('Authorization', `Bearer ${cust1Token}`)
        .send({
          agencyId: centroAgency.id,
          vehicleId: vehicle1Id,
          agencyServiceId,
          startAt: slotStartAt,
          idempotencyKey: `e2e-conc-1-${runSuffix}`,
        }),
      request(app.getHttpServer())
        .post('/api/appointments')
        .set('Authorization', `Bearer ${cust2Token}`)
        .send({
          agencyId: centroAgency.id,
          vehicleId: vehicle2Id,
          agencyServiceId,
          startAt: slotStartAt,
          idempotencyKey: `e2e-conc-2-${runSuffix}`,
        }),
    ]);

    expect(create1.status).toBe(201);
    expect(create2.status).toBe(201);

    const appt1Id = create1.body.id as string;
    const appt2Id = create2.body.id as string;
    createdAppointmentIds.push(appt1Id, appt2Id);

    // 6. Disparo simultáneo de aprobación para ambas citas en la misma franja
    const [approve1, approve2] = await Promise.all([
      request(app.getHttpServer())
        .patch(`/api/appointments/${appt1Id}/approve`)
        .set('Authorization', `Bearer ${advisorToken}`),
      request(app.getHttpServer())
        .patch(`/api/appointments/${appt2Id}/approve`)
        .set('Authorization', `Bearer ${advisorToken}`),
    ]);

    const statuses = [approve1.status, approve2.status].sort();
    expect(statuses).toEqual([200, 409]);
  }, 20_000);
});
