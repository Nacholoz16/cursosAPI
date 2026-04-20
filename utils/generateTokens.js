const jwt = require('jsonwebtoken');

const generateTokens = (res, userId) => {
    const accessToken = jwt.sign({ id: userId }, process.env.JWT_ACCESS_SECRET, {
        expiresIn: '15m',
    });

    const refreshToken = jwt.sign({ id: userId }, process.env.JWT_REFRESH_SECRET, {
        expiresIn: '7d',
    });

    const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
    };

    res.cookie('jwt_access', accessToken, {
        ...cookieOptions,
        maxAge: 15 * 60 * 1000, // 15 minutos
    });

    res.cookie('jwt_refresh', refreshToken, {
        ...cookieOptions,
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 días
    });
};

const clearTokens = (res) => {
    res.cookie('jwt_access', '', { httpOnly: true, expires: new Date(0) });
    res.cookie('jwt_refresh', '', { httpOnly: true, expires: new Date(0) });
};

module.exports = { generateTokens, clearTokens };