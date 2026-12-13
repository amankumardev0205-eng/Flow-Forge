import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@flowforge.local' },
    update: {},
    create: {
      email: 'demo@flowforge.local',
    },
  });

  console.log('Seeded Phase 0 baseline user:', {
    id: demoUser.id,
    email: demoUser.email,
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
