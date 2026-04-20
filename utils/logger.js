const isDev = process.env.NODE_ENV !== 'production';

// Colores para consola (solo en desarrollo)
const colors = {
    reset: '\x1b[0m',
    fgGreen: '\x1b[32m',
    fgYellow: '\x1b[33m',
    fgRed: '\x1b[31m',
    fgCyan: '\x1b[36m',
};

const formatMessage = (level, scope, message, data) => {
    const timestamp = new Date().toISOString();
    return {
        timestamp,
        level,
        scope,
        message,
        data,
    };
};

const print = (color, level, scope, message, data) => {
    const log = formatMessage(level, scope, message, data);

    if (isDev) {
        console.log(
            `${color}[${log.level}]${colors.reset} [${log.scope}] ${log.message}`,
            data ? data : ''
        );
    } else {
        // En producción → JSON limpio (ideal para logs centralizados)
        console.log(JSON.stringify(log));
    }
};

const logger = {
    info: (scope, message, data = null) => {
        print(colors.fgGreen, 'INFO', scope, message, data);
    },

    warn: (scope, message, data = null) => {
        print(colors.fgYellow, 'WARN', scope, message, data);
    },

    error: (scope, message, data = null) => {
        print(colors.fgRed, 'ERROR', scope, message, data);
    },

    debug: (scope, message, data = null) => {
        if (isDev) {
            print(colors.fgCyan, 'DEBUG', scope, message, data);
        }
    },
};

module.exports = logger;