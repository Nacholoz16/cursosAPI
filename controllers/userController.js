const User = require('../models/User');
const logger = require('../utils/logger');

const getUsers = async (req, res, next) => {
    try {
        logger.info('getUsers', 'Solicitud recibida');

        const users = await User.find({});
        logger.info('getUsers', 'Usuarios obtenidos', { count: users.length });

        res.json(users);
    } catch (error) {
        logger.error('getUsers', 'Error al obtener usuarios', {
            error: error.message,
            stack: error.stack
        });
        next(error);
    }
};

const getUserById = async (req, res, next) => {
    try {
        const { id } = req.params;
        logger.info('getUserById', 'Buscando usuario', { userId: id });

        const user = await User.findById(id);

        if (user) {
            logger.info('getUserById', 'Usuario encontrado', { userId: user._id });
            res.json(user);
        } else {
            logger.warn('getUserById', 'Usuario no encontrado', { userId: id });
            res.status(404);
            throw new Error('Usuario no encontrado');
        }
    } catch (error) {
        logger.error('getUserById', 'Error al obtener usuario', {
            error: error.message,
            stack: error.stack
        });
        next(error);
    }
};

const updateUser = async (req, res, next) => {
    try {
        const { id } = req.params;

        logger.info('updateUser', 'Actualizando usuario', { userId: id });
        logger.debug('updateUser', 'Payload recibido', req.body);

        const user = await User.findById(id);

        if (user) {
            logger.debug('updateUser', 'Usuario encontrado, aplicando cambios', { userId: id });

            user.name = req.body.name || user.name;
            user.nickname = req.body.nickname || user.nickname;
            user.profilePicture = req.body.profilePicture !== undefined
                ? req.body.profilePicture
                : user.profilePicture;

            const updatedUser = await user.save();

            logger.info('updateUser', 'Usuario actualizado', { userId: updatedUser._id });

            res.json(updatedUser);
        } else {
            logger.warn('updateUser', 'Usuario no encontrado', { userId: id });
            res.status(404);
            throw new Error('Usuario no encontrado');
        }
    } catch (error) {
        logger.error('updateUser', 'Error al actualizar usuario', {
            error: error.message,
            stack: error.stack
        });
        next(error);
    }
};

const deleteUser = async (req, res, next) => {
    try {
        const { id } = req.params;

        logger.info('deleteUser', 'Eliminando usuario', { userId: id });

        const user = await User.findById(id);

        if (user) {
            await user.deleteOne();

            logger.info('deleteUser', 'Usuario eliminado', { userId: id });

            res.json({ message: 'Usuario eliminado' });
        } else {
            logger.warn('deleteUser', 'Usuario no encontrado', { userId: id });
            res.status(404);
            throw new Error('Usuario no encontrado');
        }
    } catch (error) {
        logger.error('deleteUser', 'Error al eliminar usuario', {
            error: error.message,
            stack: error.stack
        });
        next(error);
    }
};

const getMe = async (req, res, next) => {
    try {
        if (!req.user) {
            res.status(401);
            logger.warn('getMe', 'No autenticado');
            throw new Error('No autenticado');
        }
        res.json(req.user);
    } catch (error) {
        logger.error('getMe', 'Error en getMe', {
            error: error.message,
            stack: error.stack
        });
        next(error);
    }
};

const setPassword = async (req, res, next) => {
    try {
        const userId = req.user._id;
        logger.info('setPassword', 'Solicitud para setear contraseña', { userId });

        const { password } = req.body;

        if (!password || password.length < 6) {
            logger.warn('setPassword', 'Contraseña inválida o muy corta', { userId });
            res.status(400);
            throw new Error('La contraseña debe tener al menos 6 caracteres');
        }

        const user = await User.findById(userId);

        if (!user) {
            logger.warn('setPassword', 'Usuario no encontrado', { userId });
            res.status(404);
            throw new Error('Usuario no encontrado');
        }

        if (user.authProviders.includes('local')) {
            logger.warn('setPassword', 'Usuario ya tiene contraseña local', { userId });
            res.status(400);
            throw new Error('La cuenta ya tiene contraseña configurada');
        }

        logger.debug('setPassword', 'Agregando autenticación local', { userId });

        user.password = password; // el pre-save hook de mongoose la hashea
        if (!user.authProviders.includes('local')) {
            user.authProviders.push('local');
        }

        await user.save();

        logger.info('setPassword', 'Contraseña configurada correctamente', {
            userId,
            providers: user.authProviders,
        });

        res.json({
            message: 'Contraseña configurada correctamente. Ya podés iniciar sesión con email y contraseña.',
            authProviders: user.authProviders,
        });

    } catch (error) {
        logger.error('setPassword', 'Error al setear contraseña', {
            error: error.message,
            stack: error.stack,
        });
        next(error);
    }
};

module.exports = { getUsers, getUserById, updateUser, deleteUser, getMe, setPassword };