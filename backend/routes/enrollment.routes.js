// File: backend/routes/enrollment.routes.js
const express = require('express');
const router = express.Router();
const enrollmentController = require('../controllers/enrollment.controller');

// [Route 1]: Đăng ký khóa học
// POST /api/enrollments
router.post('/', enrollmentController.enrollCourse);

// [Route 2]: Lấy danh sách khóa học của một người dùng
// GET /api/enrollments/user/:manguoidung
router.get('/user/:manguoidung', enrollmentController.getEnrolledCourses);

// [Route 3]: Lấy thông tin enrollment (chi tiết)
// GET /api/enrollments/:manguoidung/:makhoahoc
router.get('/:manguoidung/:makhoahoc', enrollmentController.getEnrollmentDetail);

// [Route 4]: Cập nhật trạng thái enrollment
// PUT /api/enrollments/:manguoidung/:makhoahoc
router.put('/:manguoidung/:makhoahoc', enrollmentController.updateEnrollmentStatus);

// [Route 5]: Hủy đăng ký khóa học
// DELETE /api/enrollments/:manguoidung/:makhoahoc
router.delete('/:manguoidung/:makhoahoc', enrollmentController.unenrollCourse);

// [Route 6]: Lấy danh sách người dùng đã đăng ký một khóa học
// GET /api/enrollments/course/:makhoahoc
router.get('/course/:makhoahoc', enrollmentController.getCoursEnrollments);

module.exports = router;
