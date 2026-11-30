import 'dotenv/config';
import pino from 'pino';
import type { Logger, LoggerOptions } from 'pino';

const options: LoggerOptions = {
    level: process.env.LOG_LEVEL || 'info',

    redact: {
        paths: [
            'req.headers.authorization',
            'req.headers.cookie',
            'res.headers["set-cookie"]'
        ],
        censor: '[REDACTED]'
    },

    transport: process.env.NODE_ENV !== 'production'
        ? {
            target: 'pino-pretty',
            options: {
                colorize: true
            }
        }
        : undefined
};

const logger: Logger = pino(options);

export default logger;