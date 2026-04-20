const User = require('../models/User');
const { generateTokens } = require('../utils/generateTokens');
const logger = require('../utils/logger');

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:4200';

// Genera un username único desde el email
// ej: juan.perez@gmail.com → juanperez, juanperez_2, juanperez_3...
const generateUsername = async (email) => {
    const base = email.split('@')[0].replace(/[^a-z0-9]/gi, '').toLowerCase();
    let username = base;
    let counter = 2;
    while (await User.findOne({ username })) {
        username = `${base}_${counter}`;
        counter++;
    }
    return username;
};

// Handler unificado — recibe el perfil normalizado de cualquier provider
const handleOAuthCallback = async (req, res, provider) => {
    const passportUser = req.user; // seteado por passport

    try {
        if (!passportUser || !passportUser.profile) {
            logger.error(`oauth:${provider}`, 'No se recibió perfil de passport');
            return res.redirect(`${FRONTEND_URL}/login?error=oauth_failed`);
        }

        const { profile } = passportUser;
        const providerId = profile.id;
        const email = profile.emails?.[0]?.value;
        const name = profile.displayName || profile.name?.givenName || 'Usuario';
        const picture = profile.photos?.[0]?.value || null;
        const idField = provider === 'google' ? 'googleId' : 'microsoftId';

        logger.info(`oauth:${provider}`, 'Iniciando callback OAuth', { email, providerId });

        if (!email) {
            logger.warn(`oauth:${provider}`, 'No se obtuvo email del provider', { providerId });
            return res.redirect(`${FRONTEND_URL}/login?error=no_email`);
        }

        // Buscar usuario por providerId primero (ya vinculado previamente)
        let user = await User.findOne({ [idField]: providerId });

        if (user) {
            logger.info(`oauth:${provider}`, 'Usuario encontrado por providerId', { userId: user._id });
        } else {
            // Buscar por email (puede ser cuenta local u otro provider)
            user = await User.findOne({ email });

            if (user) {
                // Cuenta existente — vincular este provider automáticamente
                logger.info(`oauth:${provider}`, 'Vinculando provider a cuenta existente', {
                    userId: user._id,
                    providers: user.authProviders,
                });

                user[idField] = providerId;

                if (!user.authProviders.includes(provider)) {
                    user.authProviders.push(provider);
                }

                // Actualizar foto si no tiene una
                if (!user.profilePicture && picture) {
                    user.profilePicture = picture;
                }

                // Email verificado por el provider
                user.emailVerified = true;

                await user.save();

                logger.info(`oauth:${provider}`, 'Provider vinculado correctamente', {
                    userId: user._id,
                    providers: user.authProviders,
                });
            } else {
                // Usuario nuevo — crear cuenta
                logger.info(`oauth:${provider}`, 'Creando nuevo usuario OAuth', { email });

                const username = await generateUsername(email);

                user = await User.create({
                    name,
                    nickname: name,
                    username,
                    email,
                    [idField]: providerId,
                    authProviders: [provider],
                    profilePicture: picture,
                    emailVerified: true,
                });

                logger.info(`oauth:${provider}`, 'Usuario OAuth creado', {
                    userId: user._id,
                    username: user.username,
                });
            }
        }

        // Generar cookies JWT — exactamente igual que el login local
        generateTokens(res, user._id);
        logger.debug(`oauth:${provider}`, 'Tokens generados, redirigiendo al frontend', {
            userId: user._id,
        });

        res.redirect(`${FRONTEND_URL}/home`);

    } catch (error) {
        logger.error(`oauth:${provider}`, 'Error en callback OAuth', {
            error: error.message,
            stack: error.stack,
        });
        res.redirect(`${FRONTEND_URL}/login?error=server_error`);
    }
};

// Controladores por provider
const googleCallback = (req, res) => handleOAuthCallback(req, res, 'google');
const microsoftCallback = (req, res) => handleOAuthCallback(req, res, 'microsoft');

module.exports = { googleCallback, microsoftCallback };