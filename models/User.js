const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const userSchema = new mongoose.Schema({
    id_user: { type: String, default: uuidv4, unique: true },
    nickname: { type: String, required: true },
    username: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },

    // --- Multi-provider ---
    // password es opcional si el usuario solo usa OAuth
    password: {
        type: String,
        required: function () { return this.authProviders.includes('local'); }
    },
    // Lista de métodos de autenticación activos para este usuario
    authProviders: {
        type: [String],
        enum: ['local', 'google', 'microsoft'],
        default: ['local']
    },
    // IDs de providers externos (null si no está vinculado)
    googleId: { type: String, default: null },
    microsoftId: { type: String, default: null },
    // ----------------------

    profilePicture: { type: String, default: null },
    emailVerified: { type: Boolean, default: false },
    role: { type: String, enum: ['admin', 'user'], default: 'user' }
}, {
    timestamps: true
});

// Hashear la contraseña antes de guardar (solo si es local y fue modificada)
userSchema.pre('save', async function () {
    if (!this.isModified('password') || !this.authProviders.includes('local')) return;
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

// Comparar contraseñas
userSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

// No enviar password en respuestas JSON
userSchema.methods.toJSON = function () {
    const obj = this.toObject();
    delete obj.password;
    return obj;
};

module.exports = mongoose.model('User', userSchema);