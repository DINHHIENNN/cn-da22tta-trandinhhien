// File: backend/routes/submission.routes.js
const express = require('express');
const router = express.Router();
const submissionController = require('../controllers/submission.controller');
const auth = require('../middlewares/auth');
const requireRole = require('../middlewares/roleMiddleware');

// GET /api/submissions/my - Lấy danh sách bài đã nộp của học viên
router.get('/my', auth, submissionController.getMySubmissions);

// GET /api/submissions/assignment/:mabaitap - Lấy danh sách nộp cho 1 bài (Teacher/Admin)
router.get('/assignment/:mabaitap', auth, requireRole(2, 3), submissionController.getSubmissionsByAssignment);

// GET /api/submissions/:manopbaitap - Xem chi tiết bài nộp
router.get('/:manopbaitap', auth, submissionController.getSubmissionDetail);

// DELETE /api/submissions/:manopbaitap - Xóa bài nộp của chính người nộp (student)
router.delete('/:manopbaitap', auth, submissionController.deleteSubmission);

// PUT /api/submissions/:manopbaitap/grade - Chấm điểm (Teacher/Admin only)
router.put('/:manopbaitap/grade', auth, requireRole(2, 3), submissionController.gradeSubmission);

module.exports = router;
