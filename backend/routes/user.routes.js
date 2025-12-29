const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const userController = require('../controllers/user.controller');
const multer = require('multer');
const path = require('path');

// Multer setup for avatar uploads
const fs = require('fs');
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const dir = path.join(__dirname, '..', 'public', 'assets', 'avatars');
        // ensure dir exists
        try { fs.mkdirSync(dir, { recursive: true }); } catch (e) { }
        cb(null, dir);
    },
    filename: function (req, file, cb) {
        const ext = path.extname(file.originalname);
        const name = `${Date.now()}-${Math.round(Math.random() * 1E9)}${ext}`;
        cb(null, name);
    }
});

// file filter + limits
const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    fileFilter: (req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
            return cb(new Error('Chỉ cho phép file ảnh (image/*).'));
        }
        cb(null, true);
    }
});

// wrapper to catch multer errors and respond with 400
const multerUpload = (req, res, next) => {
    upload.single('avatar')(req, res, (err) => {
        if (err) {
            console.error('Multer error:', err);
            // MulterError has code property, but send generic 400 with message
            return res.status(400).json({ message: err.message || 'Lỗi khi upload file.' });
        }
        try {
            console.log('Multer upload successful. content-type:', req.headers['content-type']);
            console.log('Uploaded file info:', req.file ? { originalname: req.file.originalname, mimetype: req.file.mimetype, size: req.file.size, path: req.file.path } : null);
        } catch (e) { }
        next();
    });
};

// Lấy hồ sơ người dùng hiện tại
router.get('/me', auth, userController.getMe);

// Cập nhật hồ sơ người dùng hiện tại
router.put('/me', auth, userController.updateMe);

// Xóa tài khoản hiện tại
router.delete('/me', auth, userController.deleteMe);

// Upload avatar (multipart/form-data)
router.post('/me/avatar', auth, multerUpload, userController.uploadAvatar);

module.exports = router;
