// File: backend/routes/auth.routes.js (Auth Router)

const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller'); // Import Controller/Service Logic
router.post('/register', authController.register); // <--- Dòng MỚI CẦN THÊM
// Định tuyến POST request cho /login đến hàm login trong Controller
router.post('/login', authController.login);
// Email verification removed

module.exports = router;