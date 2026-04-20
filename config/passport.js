const passport = require('passport');
const { Strategy: GoogleStrategy } = require('passport-google-oauth20');
const MicrosoftStrategy = require('passport-microsoft').Strategy; // ✅ Corregido
const logger = require('../utils/logger');

// Google Strategy (sin cambios)
passport.use(new GoogleStrategy(
    {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: 'http://localhost:3000/api/auth/google/callback',
        scope: ['profile', 'email'],
    },
    (_accessToken, _refreshToken, profile, done) => {
        logger.debug('passport:google', 'Perfil recibido de Google', {
            googleId: profile.id,
            email: profile.emails?.[0]?.value,
            name: profile.displayName,
        });
        done(null, { provider: 'google', profile });
    }
));

// Microsoft Strategy (corregido)
passport.use(new MicrosoftStrategy(
    {
        clientID: process.env.MICROSOFT_CLIENT_ID,
        clientSecret: process.env.MICROSOFT_CLIENT_SECRET,
        callbackURL: 'http://localhost:3000/api/auth/microsoft/callback',
        scope: ['user.read'],
    },
    (_accessToken, _refreshToken, profile, done) => {
        logger.debug('passport:microsoft', 'Perfil recibido de Microsoft', {
            microsoftId: profile.id,
            email: profile.emails?.[0]?.value,
            name: profile.displayName,
        });
        done(null, { provider: 'microsoft', profile });
    }
));

// No usamos sesiones de passport — usamos nuestras propias cookies JWT
passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((user, done) => done(null, user));

module.exports = passport;