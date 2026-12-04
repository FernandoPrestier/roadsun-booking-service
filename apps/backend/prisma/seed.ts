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

  // 2. Asesores de ventas y sus membresías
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

  // 3. Clientes de demostración
  const customersData = [
    {
      name: 'Cliente Demo Centro',
      email: 'cliente.centro@roadsun.demo',
      phone: '+526641000001',
    },
    {
      name: 'Cliente Demo Río',
      email: 'cliente.rio@roadsun.demo',
      phone: '+526641000002',
    },
    {
      name: 'Cliente Demo Otay',
      email: 'cliente.otay@roadsun.demo',
      phone: '+526641000003',
    },
  ];

  for (const customer of customersData) {
    await prisma.customer.upsert({
      where: { email: customer.email },
      update: {
        name: customer.name,
        passwordHash,
        phone: customer.phone,
        isActive: true,
      },
      create: {
        name: customer.name,
        email: customer.email,
        passwordHash,
        phone: customer.phone,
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
