import type { PrismaClient } from './generated/prisma/client.ts';

let prisma: PrismaClient | undefined;

try {
    prisma = (await import('./config/db.ts')).default;

    const userCount: number = await prisma.user.count();

    console.log('Database connection successful');
    console.log('Total users:', userCount);

} catch (error: unknown) {
    console.error('Database connection failed:', error);
    process.exitCode = 1;

} finally {
    if (prisma) {
        try {
            await prisma.$disconnect();
        } catch (error: unknown) {
            console.error('Database cleanup failed:', error);
            process.exitCode = 1;
        }
    }
}