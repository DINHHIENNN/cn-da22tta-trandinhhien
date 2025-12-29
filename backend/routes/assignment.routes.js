// File: backend/routes/assignment.routes.js
const express = require('express');
const router = express.Router();
const assignmentController = require('../controllers/assignment.controller');
const submissionController = require('../controllers/submission.controller');
const answerController = require('../controllers/answer.controller');
const auth = require('../middlewares/auth');
const requireRole = require('../middlewares/roleMiddleware');

// [Assignment Routes]
// GET /api/assignments/:mabaitap - Xem chi tiết bài tập
router.get('/:mabaitap', assignmentController.getAssignmentDetail);

// PUT /api/assignments/:mabaitap - Cập nhật bài tập (Teacher/Admin only)
router.put('/:mabaitap', auth, requireRole(1, 2, 3), assignmentController.updateAssignment);

// DELETE /api/assignments/:mabaitap - Xóa bài tập (Teacher/Admin only)
router.delete('/:mabaitap', auth, requireRole(1, 2, 3), assignmentController.deleteAssignment);

// [Submission Routes for specific assignment]
// POST /api/assignments/:mabaitap/submit - Nộp bài (Student)
router.post('/:mabaitap/submit', auth, submissionController.submitAssignment);

// GET /api/assignments/:mabaitap/submissions - Xem danh sách nộp bài (Teacher/Admin only)
router.get('/:mabaitap/submissions', auth, requireRole(1, 2, 3), submissionController.getSubmissionsByAssignment);

// GET /api/assignments/:mabaitap/answers - Lấy danh sách giải đáp/bình luận cho bài tập
router.get('/:mabaitap/answers', answerController.getAnswersByAssignment);

// POST /api/assignments/:mabaitap/answers - Tạo giải đáp/bình luận (authenticated)
router.post('/:mabaitap/answers', auth, answerController.postAnswer);

module.exports = router;
