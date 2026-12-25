import pino from "pino"

export const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  redact: [
    'req.headers.authorization',
    'req.headers.cookie',
    'res.headers["set-cookie"]',
    '*.password',
    '*.token',
  ],
    transport: {
        targets: [
            // terminal
            process.env.NODE_ENV === 'development'
                ? { target: 'pino-pretty' }
                : { target: 'pino/file', options: { destination: 1 } },
            // rotating file
            {
                target: 'pino-roll',
                options: {
                file: './logs/app',
                extension: '.log',
                frequency: 'daily',
                size: '10m',
                limit: { count: 14 },
                mkdir: true,
                },
            },
        ],
  },
});