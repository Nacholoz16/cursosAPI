const jwt = require('jsonwebtoken');
const User = require('../models/User');
const logger = require('../utils/logger');

const protect = async (req, res, next) => {
    const token = req.cookies.jwt_access;

    if (!token) {
        logger.warn('protect', 'No hay token de acceso', {
            path: req.originalUrl,
            ip: req.ip
        });

        return res.status(401).json({ message: 'No autorizado, no hay token de acceso' });
    }

    try {
        logger.debug('protect', 'Verificando token');

        const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

        logger.debug('protect', 'Token válido', { userId: decoded.id });

        const user = await User.findById(decoded.id).select('-password');

        if (!user) {
            logger.warn('protect', 'Usuario no encontrado en token', { userId: decoded.id });
            return res.status(401).json({ message: 'No autorizado, usuario no existe' });
        }

        req.user = user;

        logger.info('protect', 'Usuario autenticado', {
            userId: user._id,
            path: req.originalUrl
        });

        next();
    } catch (error) {
        logger.warn('protect', 'Token inválido o expirado', {
            error: error.message,
            path: req.originalUrl
        });

        res.status(401).json({ message: 'No autorizado, token fallido o expirado' });
    }
};

const admin = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        logger.info('admin', 'Acceso autorizado como admin', {
            userId: req.user._id,
            path: req.originalUrl
        });
        next();
    } else {
        logger.warn('admin', 'Acceso denegado (no admin)', {
            userId: req.user?._id,
            path: req.originalUrl
        });

        res.status(403).json({ message: 'No autorizado como administrador' });
    }
};

module.exports = { protect, admin };