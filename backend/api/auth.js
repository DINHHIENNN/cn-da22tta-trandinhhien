// api/auth.js
const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller'); // Đảm bảo đường dẫn này đúng

// Tuyến đường (Routes) cho Authentication
// POST /api/auth/register
router.post('/register', authController.register);

// POST /api/auth/login
router.post('/login', authController.login);

module.exports = router;