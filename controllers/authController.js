const User = require('../models/User');
const { generateTokens, clearTokens } = require('../utils/generateTokens');
const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');

// Registro de usuario
const register = async (req, res, next) => {
    try {
        logger.debug('register', 'Request body recibido', {
            name: req.body.name,
            nickname: req.body.nickname,
            username: req.body.username,
            email: req.body.email
        });

        const { name, nickname, username, email, password } = req.body;

        if (!name || !nickname || !username || !email || !password) {
            logger.warn('register', 'Faltan campos requeridos');
            res.status(400);
            throw new Error('Por favor, incluye todos los campos requeridos');
        }

        logger.info('register', 'Verificando si usuario existe');
        const userExists = await User.findOne({ $or: [{ email }, { username }] });

        if (userExists) {
            logger.warn('register', 'Usuario ya existe', { userId: userExists._id });
            res.status(400);
            throw new Error('El usuario o email ya existe');
        }

        logger.info('register', 'Creando usuario');
        const user = await User.create({ name, nickname, username, email, password });

        logger.info('register', 'Usuario creado', { userId: user._id });

        generateTokens(res, user._id);
        logger.debug('register', 'Tokens generados');

        res.status(201).json({ message: 'Usuario registrado exitosamente', user });
    } catch (error) {
        logger.error('register', 'Error en registro', error.message);
        next(error);
    }
};

// Login
const login = async (req, res, next) => {
    try {
        const { identifier, password } = req.body;

        logger.info('login', 'Intento de login', { identifier });

        if (!identifier || !password) {
            logger.warn('login', 'Credenciales faltantes');
            res.status(400);
            throw new Error('Por favor, proporciona credenciales válidas');
        }

        logger.debug('login', 'Buscando usuario');
        const user = await User.findOne({
            $or: [{ email: identifier }, { username: identifier }]
        });

        if (!user) {
            logger.warn('login', 'Usuario no encontrado');
        }

        if (user) {
            // Verificar que esta cuenta tenga login local habilitado
            if (!user.authProviders.includes('local')) {
                const providers = user.authProviders.join(' o ');
                logger.warn('login', 'Intento de login local en cuenta OAuth', {
                    userId: user._id,
                    authProviders: user.authProviders,
                });
                res.status(401);
                throw new Error(`Esta cuenta usa ${providers} para ingresar. Podés agregar una contraseña desde tu perfil.`);
            }

            if (await user.matchPassword(password)) {
                logger.info('login', 'Login exitoso', { userId: user._id });
                generateTokens(res, user._id);
                logger.debug('login', 'Tokens generados');
                res.json({ message: 'Login exitoso', user });
            } else {
                logger.warn('login', 'Credenciales inválidas');
                res.status(401);
                throw new Error('Credenciales inválidas');
            }
        } else {
            logger.warn('login', 'Credenciales inválidas');
            res.status(401);
            throw new Error('Credenciales inválidas');
        }
    } catch (error) {
        logger.error('login', 'Error en login', error.message);
        next(error);
    }
};

// Logout
const logout = (req, res) => {
    logger.info('logout', 'Cerrando sesión');
    clearTokens(res);
    res.json({ message: 'Sesión cerrada exitosamente' });
};

// Refresh Token
const refresh = async (req, res, next) => {
    try {
        logger.info('refresh', 'Intento de refresh token');

        const refreshToken = req.cookies.jwt_refresh;

        if (!refreshToken) {
            logger.warn('refresh', 'No se envió refresh token');
            res.status(401);
            throw new Error('No hay refresh token, inicie sesión nuevamente');
        }

        logger.debug('refresh', 'Verificando token');
        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

        logger.debug('refresh', 'Token válido', { userId: decoded.id });

        const user = await User.findById(decoded.id);

        if (!user) {
            logger.warn('refresh', 'Usuario no encontrado para token');
            res.status(401);
            throw new Error('Token inválido');
        }

        logger.info('refresh', 'Generando nuevo access token');

        const newAccessToken = jwt.sign(
            { id: user._id },
            process.env.JWT_ACCESS_SECRET,
            { expiresIn: '15m' }
        );

        res.cookie('jwt_access', newAccessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 15 * 60 * 1000,
        });

        logger.debug('refresh', 'Access token actualizado');

        res.json({ message: 'Token renovado' });
    } catch (error) {
        logger.error('refresh', 'Error en refresh', error.message);
        res.status(401);
        next(new Error('Refresh token expirado o inválido'));
    }
};

module.exports = { register, login, logout, refresh };