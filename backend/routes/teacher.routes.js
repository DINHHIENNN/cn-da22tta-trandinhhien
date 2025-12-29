const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const requireRole = require('../middlewares/roleMiddleware');
const teacherController = require('../controllers/teacher.controller');

// All routes require auth and role 1 (teacher), 2 (teacher?), or 3 (admin)
// Include 3 so admins inherit teacher privileges
router.use(auth, requireRole(1, 2, 3));

// Courses owned by teacher
router.get('/courses', teacherController.getMyCourses);
router.post('/courses', teacherController.createMyCourse);
router.put('/courses/:makhoahoc', teacherController.updateMyCourse);
router.delete('/courses/:makhoahoc', teacherController.deleteMyCourse);

// Students of a specific course
router.get('/courses/:makhoahoc/students', teacherController.getCourseStudents);

// Teacher stats
router.get('/stats', teacherController.myStats);
router.get('/courses/:makhoahoc/stats', teacherController.courseStats);

// Lessons of a specific course
router.get('/courses/:makhoahoc/lessons', teacherController.getCourseLessons);
router.post('/courses/:makhoahoc/lessons', teacherController.createCourseLesson);

// Manage single lesson
router.put('/lessons/:mabaihoc', teacherController.updateLesson);
router.delete('/lessons/:mabaihoc', teacherController.deleteLesson);

module.exports = router;
