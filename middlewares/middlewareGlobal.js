const logger = require('../utils/logger');

const requestLogger = (req, res, next) => {
    logger.info('request', 'Nueva request', {
        method: req.method,
        path: req.originalUrl,
        ip: req.ip
    });
    next();
};

module.exports = requestLogger;