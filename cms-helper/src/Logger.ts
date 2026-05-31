import { createLogger, format, transports, Logger } from 'winston';

const levels = {
    error: 0,
    warn: 1,
    info: 2,
    http: 3,
    debug: 4,
};

const level = () => {
    const env = process.env.NODE_ENV || 'development';
    const isDevelopment = env === 'development';
    return isDevelopment ? 'debug' : 'warn';
};

const colors = {
    error: 'red',
    warn: 'yellow',
    info: 'green',
    http: 'magenta',
    debug: 'white',
};

// Add custom colors to Winston
format.colorize({ colors });

const logFormat = format.combine(
    format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    format.colorize({ all: true }),
    format.json()
);

const logger: Logger = createLogger({
    level: level(),
    levels,
    format: logFormat,
    transports: [
        new transports.Console()
    ],
    exceptionHandlers: [
        new transports.Console(),
        // new transports.File({ filename: 'logs/exceptions.log' }),
    ],
    rejectionHandlers: [
        new transports.Console(),
        // new transports.File({ filename: 'logs/rejections.log' }),
    ],
    exitOnError: false, // Prevents the process from exiting on uncaught exceptions
});

export default logger;