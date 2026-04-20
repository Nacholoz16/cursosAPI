const express = require('express');
const router = express.Router();
const { getUsers, getUserById, updateUser, deleteUser, getMe, setPassword } = require('../controllers/userController'); // agregar setPassword
const { protect, admin } = require('../middlewares/authMiddleware');

router.route('/')
    .get(protect, admin, getUsers);

router.get('/me', protect, getMe);
router.put('/me/password', protect, setPassword); // NUEVO — setear contraseña para usuarios OAuth

router.route('/:id')
    .get(protect, getUserById)
    .put(protect, updateUser)
    .delete(protect, admin, deleteUser);

module.exports = router;