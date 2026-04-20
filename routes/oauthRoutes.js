const express = require('express');
const router = express.Router();
const passport = require('../config/passport');
const { googleCallback, microsoftCallback } = require('../controllers/oauthController');

// ── Google ─────────────────────────────────────────────────────────────────

// Inicia el flujo — el browser redirige a Google
router.get('/google',
    passport.authenticate('google', { scope: ['profile', 'email'], session: false })
);

// Google devuelve al usuario aquí tras autorizar
router.get('/google/callback',
    passport.authenticate('google', { failureRedirect: '/login?error=google_failed', session: false }),
    googleCallback
);

// ── Microsoft ──────────────────────────────────────────────────────────────

// Inicia el flujo — el browser redirige a Microsoft
router.get('/microsoft',
    passport.authenticate('microsoft', { session: false })
);

// Microsoft devuelve al usuario aquí tras autorizar
router.get('/microsoft/callback',
    passport.authenticate('microsoft', { failureRedirect: '/login?error=microsoft_failed', session: false }),
    microsoftCallback
);

module.exports = router;