import nextEnv from '@next/env';

nextEnv.loadEnvConfig(process.cwd());

const databaseUrl = process.env.DATABASE_URL;
if (
  !databaseUrl ||
  !['localhost', '127.0.0.1', '::1'].includes(new URL(databaseUrl).hostname) ||
  !process.argv.includes('--confirm')
) {
  throw new Error(
    'Legacy board deletion requires a local database and --confirm'
  );
}

const { prisma } = await import('../../lib/prisma.ts');
try {
  const result = await prisma.board.deleteMany({ where: { projectId: null } });
  console.log(`Deleted ${result.count} legacy boards`);
} finally {
  await prisma.$disconnect();
}
