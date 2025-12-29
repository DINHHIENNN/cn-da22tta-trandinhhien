
const express = require('express');
const router = express.Router();
// Import Controller
const courseController = require('../controllers/course.controller');

// [Route 1]: Lấy danh sách tất cả khóa học
// GET /api/courses
router.get('/', courseController.getCourses);

// [Route 2]: Lấy chi tiết khóa học theo mã
// GET /api/courses/:makhoahoc
router.get('/:makhoahoc', courseController.getCourseDetail);

// Course progress endpoints
router.get('/:makhoahoc/progress', courseController.getCourseProgress);
router.get('/:makhoahoc/progress/all', courseController.getCourseProgressAll);
router.post('/:makhoahoc/progress/complete', courseController.completeAssignment);

// [Route 3]: Tạo khóa học mới
// POST /api/courses
router.post('/', courseController.createCourse);

// [Route 4]: Cập nhật khóa học
// PUT /api/courses/:makhoahoc
router.put('/:makhoahoc', courseController.updateCourse);

// [Route 5]: Xóa khóa học
// DELETE /api/courses/:makhoahoc
router.delete('/:makhoahoc', courseController.deleteCourse);

module.exports = router;