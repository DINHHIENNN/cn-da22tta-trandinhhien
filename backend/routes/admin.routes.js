const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const auth = require('../middlewares/auth');
const requireRole = require('../middlewares/roleMiddleware');

// Admin-only user management
router.post('/users', auth, requireRole(3), adminController.createUser);
router.get('/users', auth, requireRole(3), adminController.listUsers);
router.put('/users/:id', auth, requireRole(3), adminController.updateUser);
router.delete('/users/:id', auth, requireRole(3), adminController.deleteUser);
// Statistics endpoints: JSON and CSV export
router.get('/users/stats', auth, requireRole(3), adminController.userStats);
router.get('/users/stats/export', auth, requireRole(3), adminController.exportUserStats);

module.exports = router;
