const logger = require('../utils/logger');

const notFound = (req, res, next) => {
    const message = `Ruta no encontrada - ${req.originalUrl}`;

    logger.warn('notFound', message, {
        method: req.method,
        path: req.originalUrl
    });

    const error = new Error(message);
    res.status(404);
    next(error);
};

const errorHandler = (err, req, res, next) => {
    let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    let message = err.message;

    // Manejo específico de Mongoose
    if (err.name === 'CastError' && err.kind === 'ObjectId') {
        statusCode = 404;
        message = 'Recurso no encontrado';
    }

    logger.error('errorHandler', 'Error en backend', {
        message: err.message,
        stack: err.stack,
        method: req.method,
        path: req.originalUrl,
        statusCode
    });

    res.status(statusCode).json({
        message,
        stack: process.env.NODE_ENV === 'production' ? null : err.stack,
    });
};

module.exports = { notFound, errorHandler };