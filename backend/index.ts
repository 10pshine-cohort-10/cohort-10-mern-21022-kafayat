import 'dotenv/config';
import express from 'express';
import type { Application, Request, Response } from 'express';
import { pinoHttp } from 'pino-http';
import logger from './config/logger.ts';

const app: Application = express();
const PORT: number = Number(process.env.PORT || 3000);

// Middleware
app.use(pinoHttp({ logger }));
app.use(express.json());

// Routes
app.get('/health', (req: Request, res: Response): void => {
    res.status(200).json({
        status: 'success',
        message: 'Notes API is running'
    });
});

// Start server
const server = app.listen(PORT, (): void => {
    logger.info(`Server running on port ${PORT}`);
});

server.on('error', (error: Error): void => {
    logger.error({ err: error }, 'Failed to start server');
    process.exitCode = 1;
});
