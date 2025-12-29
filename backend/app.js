// File: backend/app.js

const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth.routes');
const courseRoutes = require('./routes/course.routes');
const lessonRoutes = require('./routes/lesson.routes');
const enrollmentRoutes = require('./routes/enrollment.routes');
const teacherRoutes = require('./routes/teacher.routes');
const assignmentRoutes = require('./routes/assignment.routes');
const submissionRoutes = require('./routes/submission.routes');
const userRoutes = require('./routes/user.routes');
const uploadRoutes = require('./routes/upload.routes');
const answerRoutes = require('./routes/answer.routes');
const notificationRoutes = require('./routes/notification.routes');
const adminRoutes = require('./routes/admin.routes');

const app = express();

// Middlewares
// Cho phép tất cả các nguồn gốc truy cập (rất cần thiết cho Frontend dev)
app.use(cors());
// Cho phép Express đọc dữ liệu JSON gửi từ request body
// Tăng giới hạn payload để chấp nhận ảnh nhỏ được gửi dưới dạng DataURL (base64)
// Increase limits for large base64 payloads (avatars). Adjust if necessary.
app.use(express.json({ limit: '20mb' }));
// Also parse URL-encoded bodies with the same limit
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Phục vụ static files (videos, images, etc.) từ thư mục public
app.use('/public', express.static('public'));
app.use('/assets', express.static('public/assets'));

// Routes
// Gắn Auth routes vào tiền tố /api/auth
app.use('/api/auth', authRoutes);
// Gắn Course routes vào tiền tố /api/courses
app.use('/api/courses', courseRoutes);
// Gắn Lesson routes vào tiền tố /api/lessons
app.use('/api/lessons', lessonRoutes);
// Gắn Enrollment routes vào tiền tố /api/enrollments
app.use('/api/enrollments', enrollmentRoutes);
// Teacher routes (protected)
app.use('/api/teacher', teacherRoutes);
// Assignment routes
app.use('/api/assignments', assignmentRoutes);
// Submission routes
app.use('/api/submissions', submissionRoutes);
// Notification routes
app.use('/api/notifications', notificationRoutes);
// Uploads route
app.use('/api/uploads', uploadRoutes);
// Admin routes (user management)
app.use('/api/admin', adminRoutes);
// User profile routes
app.use('/api/users', userRoutes);
// Answer routes (update/delete)
app.use('/api/answers', answerRoutes);

// Route mặc định kiểm tra API health
app.get('/', (req, res) => {
    res.send('API đang chạy...');
});

// Serve uploaded files
app.use('/uploads', express.static('public/uploads'));

// Xuất ứng dụng Express 
// Global error handler (capture multer and other errors)
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err && err.message ? err.message : err);
    if (err && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ message: 'File quá lớn. Kích thước tối đa 200MB.' });
    }
    if (err && err.name === 'MulterError') {
        return res.status(400).json({ message: err.message || 'Lỗi upload file.' });
    }
    res.status(err.status || 500).json({ message: err.message || 'Lỗi server nội bộ.' });
});

module.exports = app;