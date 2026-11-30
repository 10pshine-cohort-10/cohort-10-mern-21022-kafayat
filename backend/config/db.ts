import 'dotenv/config';
import { PrismaClient } from '../generated/prisma/client.ts';
import { PrismaPg } from '@prisma/adapter-pg';

const databaseUrl: string | undefined = process.env.DATABASE_URL;

if (!databaseUrl?.trim()) {
    throw new Error('DATABASE_URL environment variable is required');
}

const adapter: PrismaPg = new PrismaPg({
    connectionString: databaseUrl
});

const prisma: PrismaClient = new PrismaClient({ adapter });

export default prisma;