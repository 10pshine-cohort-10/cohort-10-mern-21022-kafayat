import 'dotenv/config';
import express from 'express';
import pinoHttp from 'pino-http';
import logger from './config/logger.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(pinoHttp({ logger }));
app.use(express.json());

// Routes
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'success',
        message: 'Notes API is running'
    });
});

// Start server
app.listen(PORT, () => {
    logger.info(`Server running on port ${PORT}`);
});