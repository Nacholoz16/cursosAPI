require('dotenv').config();
const express = require('express');
const cookieParser = require('cookie-parser');
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const oauthRoutes = require('./routes/oauthRoutes'); // NUEVO
const passport = require('./config/passport');    // NUEVO

const cors = require('cors');
const requestLogger = require('./middlewares/middlewareGlobal');

connectDB();

const app = express();

// Middlewares globales
app.use(requestLogger); // movido arriba para loggear todas las requests

app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:4200',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Origin', 'X-Requested-With', 'Content-Type', 'Accept', 'Authorization']
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(passport.initialize()); // NUEVO — inicializar passport (sin sesiones)

// Rutas
app.use('/api/auth', authRoutes);
app.use('/api/auth', oauthRoutes); // NUEVO — mismo prefijo para mantener consistencia
app.use('/api/users', userRoutes);

// Manejo de errores centralizado
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor corriendo en modo ${process.env.NODE_ENV} en el puerto ${PORT}`);
});