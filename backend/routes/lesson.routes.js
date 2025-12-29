// File: backend/routes/lesson.routes.js
const express = require('express');
const router = express.Router();
const lessonController = require('../controllers/lesson.controller');
const commentController = require('../controllers/comment.controller');
const assignmentController = require('../controllers/assignment.controller');
const auth = require('../middlewares/auth');
const requireRole = require('../middlewares/roleMiddleware');

// [Route 1]: Lấy danh sách bài học của một khóa học
// GET /api/lessons/course/:makhoahoc
router.get('/course/:makhoahoc', lessonController.getLessonsByCourse);

// [Route 2]: Lấy chi tiết một bài học
// GET /api/lessons/:mabaihoc
router.get('/:mabaihoc', lessonController.getLessonDetail);

// [Route 3]: Tạo bài học mới
// POST /api/lessons
router.post('/', lessonController.createLesson);

// [Route 4]: Cập nhật bài học
// PUT /api/lessons/:mabaihoc
router.put('/:mabaihoc', lessonController.updateLesson);

// [Route 5]: Xóa bài học
// DELETE /api/lessons/:mabaihoc
router.delete('/:mabaihoc', lessonController.deleteLesson);

// [Comments]: Lấy/Gửi bình luận theo bài học
// GET /api/lessons/:mabaihoc/comments
router.get('/:mabaihoc/comments', commentController.getCommentsByLesson);
// POST /api/lessons/:mabaihoc/comments (Yêu cầu đăng nhập)
router.post('/:mabaihoc/comments', auth, commentController.createComment);
// DELETE /api/lessons/:mabaihoc/comments/:mabinhluan (Yêu cầu đăng nhập)
router.delete('/:mabaihoc/comments/:mabinhluan', auth, commentController.deleteComment);

// [Assignments]: Lấy/Tạo bài tập theo bài học
// GET /api/lessons/:mabaihoc/assignments
router.get('/:mabaihoc/assignments', assignmentController.getAssignmentsByLesson);
// POST /api/lessons/:mabaihoc/assignments (Teacher/Admin only)
router.post('/:mabaihoc/assignments', auth, requireRole(1, 2, 3), assignmentController.createAssignment);

module.exports = router;
