import 'dotenv/config';
import { randomBytes, scryptSync } from 'node:crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function createUnusableSeedHash(): string {
  const randomSecret = randomBytes(32);
  const salt = randomBytes(16);
  const derived = scryptSync(randomSecret, salt, 64).toString('hex');
  return `!seeded-unusable$${salt.toString('hex')}$${derived}`;
}

async function main() {
  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@flowforge.local' },
    update: {},
    create: {
      email: 'demo@flowforge.local',
      name: 'FlowForge Demo',
      passwordHash: createUnusableSeedHash(),
    },
  });

  console.log('Seeded baseline user:', {
    id: demoUser.id,
    email: demoUser.email,
    name: demoUser.name,
  });
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
