import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  AgencyRole,
  PrismaClient,
  SystemRole,
} from '../src/generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not configured');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const DEMO_PASSWORD = 'RoadsunDemo2026!';
const SALT_ROUNDS = 12;

function utcTime(hours: number, minutes = 0): Date {
  return new Date(Date.UTC(1970, 0, 1, hours, minutes, 0));
}

async function main() {
  console.log('Starting ROADSUN database seed...');

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, SALT_ROUNDS);

  // 1. Agencias (Tijuana, B.C.)
  const agenciesData = [
    {
      name: 'ROADSUN Tijuana Centro',
      address: 'Blvd. Agua Caliente 1050, Zona Centro, 22000 Tijuana, B.C.',
      timezone: 'America/Tijuana',
    },
    {
      name: 'ROADSUN Tijuana Río',
      address:
        'Paseo de los Héroes 9410, Zona Urbana Río Tijuana, 22010 Tijuana, B.C.',
      timezone: 'America/Tijuana',
    },
    {
      name: 'ROADSUN Tijuana Otay',
      address:
        'Calz. Tecnológico 14500, Otay Constituyentes, 22454 Tijuana, B.C.',
      timezone: 'America/Tijuana',
    },
  ];

  const agenciesByName = new Map<string, string>();

  for (const agency of agenciesData) {
    const record = await prisma.agency.upsert({
      where: { name: agency.name },
      update: {
        address: agency.address,
        timezone: agency.timezone,
        isActive: true,
      },
      create: {
        name: agency.name,
        address: agency.address,
        timezone: agency.timezone,
        isActive: true,
      },
    });
    agenciesByName.set(agency.name, record.id);
  }

  // 2. Horarios semanales por agencia (Lunes=1 a Sábado=6, 08:00 - 17:00)
  for (const agencyId of agenciesByName.values()) {
    const existingSchedules = await prisma.agencySchedule.count({
      where: { agencyId },
    });

    if (existingSchedules === 0) {
      const days = [0, 1, 2, 3, 4, 5, 6];
      await prisma.agencySchedule.createMany({
        data: days.map((dayOfWeek) => ({
          agencyId,
          dayOfWeek,
          startTime: utcTime(8, 0),
          endTime: dayOfWeek === 6 ? utcTime(14, 0) : utcTime(17, 0),
          isActive: true,
        })),
      });
    }
  }

  // 3. Catálogo de servicios y asignación por agencia
  const servicesCatalog = [
    {
      name: 'Mantenimiento Preventivo Menor',
      description:
        'Cambio de aceite sintético, filtro e inspección multipuntos.',
      durationMinutes: 60,
      slotIntervalMinutes: 60,
    },
    {
      name: 'Servicio de Frenos y Suspensión',
      description:
        'Revisión y cambio de balatas, rectificado de discos y alineación.',
      durationMinutes: 120,
      slotIntervalMinutes: 60,
    },
    {
      name: 'Diagnóstico Electrónico General',
      description:
        'Escaneo computarizado de motor, transmisión y sistemas eléctricos.',
      durationMinutes: 60,
      slotIntervalMinutes: 60,
    },
  ];

  for (const srv of servicesCatalog) {
    const serviceRecord = await prisma.service.upsert({
      where: { name: srv.name },
      update: {
        description: srv.description,
        isActive: true,
      },
      create: {
        name: srv.name,
        description: srv.description,
        isActive: true,
      },
    });

    for (const agencyId of agenciesByName.values()) {
      await prisma.agencyService.upsert({
        where: {
          agencyId_serviceId: {
            agencyId,
            serviceId: serviceRecord.id,
          },
        },
        update: {
          durationMinutes: srv.durationMinutes,
          slotIntervalMinutes: srv.slotIntervalMinutes,
          isActive: true,
        },
        create: {
          agencyId,
          serviceId: serviceRecord.id,
          durationMinutes: srv.durationMinutes,
          slotIntervalMinutes: srv.slotIntervalMinutes,
          isActive: true,
        },
      });
    }
  }

  // 4. Asesores de ventas y sus membresías
  const advisorsData = [
    {
      name: 'Asesor ROADSUN Centro',
      email: 'centro@roadsun.demo',
      agencyName: 'ROADSUN Tijuana Centro',
    },
    {
      name: 'Asesor ROADSUN Río',
      email: 'rio@roadsun.demo',
      agencyName: 'ROADSUN Tijuana Río',
    },
    {
      name: 'Asesor ROADSUN Otay',
      email: 'otay@roadsun.demo',
      agencyName: 'ROADSUN Tijuana Otay',
    },
  ];

  for (const advisor of advisorsData) {
    const agencyId = agenciesByName.get(advisor.agencyName);
    if (!agencyId) {
      throw new Error(`Agency not found for advisor: ${advisor.agencyName}`);
    }

    const user = await prisma.user.upsert({
      where: { email: advisor.email },
      update: {
        name: advisor.name,
        passwordHash,
        systemRole: SystemRole.EMPLOYEE,
        isActive: true,
      },
      create: {
        name: advisor.name,
        email: advisor.email,
        passwordHash,
        systemRole: SystemRole.EMPLOYEE,
        isActive: true,
      },
    });

    await prisma.agencyMembership.upsert({
      where: {
        userId_agencyId: {
          userId: user.id,
          agencyId,
        },
      },
      update: {
        role: AgencyRole.ADVISOR,
        isActive: true,
      },
      create: {
        userId: user.id,
        agencyId,
        role: AgencyRole.ADVISOR,
        isActive: true,
      },
    });
  }

  // 5. Catálogo base de vehículos (Marcas, Modelos, Años)
  const toyota = await prisma.brand.upsert({
    where: { name: 'Toyota' },
    update: { isActive: true },
    create: { name: 'Toyota', isActive: true },
  });

  const nissan = await prisma.brand.upsert({
    where: { name: 'Nissan' },
    update: { isActive: true },
    create: { name: 'Nissan', isActive: true },
  });

  const corolla = await prisma.vehicleModel.upsert({
    where: { brandId_name: { brandId: toyota.id, name: 'Corolla' } },
    update: { isActive: true },
    create: { brandId: toyota.id, name: 'Corolla', isActive: true },
  });

  const rav4 = await prisma.vehicleModel.upsert({
    where: { brandId_name: { brandId: toyota.id, name: 'RAV4' } },
    update: { isActive: true },
    create: { brandId: toyota.id, name: 'RAV4', isActive: true },
  });

  const sentra = await prisma.vehicleModel.upsert({
    where: { brandId_name: { brandId: nissan.id, name: 'Sentra' } },
    update: { isActive: true },
    create: { brandId: nissan.id, name: 'Sentra', isActive: true },
  });

  const year2023 = await prisma.vehicleYear.upsert({
    where: { year: 2023 },
    update: { isActive: true },
    create: { year: 2023, isActive: true },
  });

  const year2024 = await prisma.vehicleYear.upsert({
    where: { year: 2024 },
    update: { isActive: true },
    create: { year: 2024, isActive: true },
  });

  // 6. Clientes de demostración y sus vehículos
  const customersData = [
    {
      name: 'Cliente Demo Centro',
      email: 'cliente.centro@roadsun.demo',
      phone: '+526641000001',
      vehicle: {
        brandId: toyota.id,
        modelId: corolla.id,
        yearId: year2023.id,
        vin: '1NXBR32E85Z000001',
        licensePlate: 'BCN-1001',
      },
    },
    {
      name: 'Cliente Demo Río',
      email: 'cliente.rio@roadsun.demo',
      phone: '+526641000002',
      vehicle: {
        brandId: toyota.id,
        modelId: rav4.id,
        yearId: year2024.id,
        vin: '2T3BFREV4JW000002',
        licensePlate: 'BCN-1002',
      },
    },
    {
      name: 'Cliente Demo Otay',
      email: 'cliente.otay@roadsun.demo',
      phone: '+526641000003',
      vehicle: {
        brandId: nissan.id,
        modelId: sentra.id,
        yearId: year2024.id,
        vin: '3N1AB8CV5MY000003',
        licensePlate: 'BCN-1003',
      },
    },
  ];

  for (const item of customersData) {
    const customer = await prisma.customer.upsert({
      where: { email: item.email },
      update: {
        name: item.name,
        passwordHash,
        phone: item.phone,
        isActive: true,
      },
      create: {
        name: item.name,
        email: item.email,
        passwordHash,
        phone: item.phone,
        isActive: true,
      },
    });

    await prisma.vehicle.upsert({
      where: { vin: item.vehicle.vin },
      update: {
        customerId: customer.id,
        brandId: item.vehicle.brandId,
        modelId: item.vehicle.modelId,
        yearId: item.vehicle.yearId,
        licensePlate: item.vehicle.licensePlate,
        isActive: true,
      },
      create: {
        customerId: customer.id,
        brandId: item.vehicle.brandId,
        modelId: item.vehicle.modelId,
        yearId: item.vehicle.yearId,
        vin: item.vehicle.vin,
        licensePlate: item.vehicle.licensePlate,
        isActive: true,
      },
    });
  }

  console.log('ROADSUN database seed completed successfully.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
