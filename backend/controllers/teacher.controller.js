const { KhoaHoc, Lesson, Enrollment, User, BaiTap, NopBaiTap } = require('../models');
const { Op } = require('sequelize');

// Helper: ensure owner or admin (role 3 is admin)
const ensureOwnerOrAdmin = (req, course) => {
    const isAdmin = req.user.role === 3;
    return isAdmin || course.manguoidung === req.user.id;
};

// GET /api/teacher/courses - list own courses
exports.getMyCourses = async (req, res) => {
    try {
        console.log('getMyCourses called - req.user =', req.user);
        const courses = await KhoaHoc.findAll({
            where: { manguoidung: req.user.id },
            attributes: ['makhoahoc', 'tenkhoahoc', 'mota', 'ngaytao', 'manguoidung']
        });
        res.json(courses);
    } catch (err) {
        console.error('getMyCourses error:', err);
        res.status(500).json({ message: 'Lỗi server.' });
    }
};

// POST /api/teacher/courses - create course (owner becomes current user)
exports.createMyCourse = async (req, res) => {
    try {
        const { tenkhoahoc, mota, matkhau } = req.body;
        if (!tenkhoahoc) return res.status(400).json({ message: 'Thiếu tên khóa học.' });

        const lastCourse = await KhoaHoc.findOne({ order: [['makhoahoc', 'DESC']], attributes: ['makhoahoc'] });
        let newCode = 'KH001';
        if (lastCourse?.makhoahoc) {
            const n = parseInt(lastCourse.makhoahoc.replace(/\D/g, '')) || 0;
            newCode = `KH${String(n + 1).padStart(3, '0')}`;
        }

        const course = await KhoaHoc.create({
            makhoahoc: newCode,
            tenkhoahoc,
            mota: mota || '',
            manguoidung: req.user.id,
            matkhau: matkhau || null,
            ngaytao: new Date()
        });
        res.status(201).json(course);
    } catch (err) {
        console.error('createMyCourse error:', err);
        res.status(500).json({ message: 'Lỗi server.' });
    }
};

// PUT /api/teacher/courses/:makhoahoc - update own course
exports.updateMyCourse = async (req, res) => {
    try {
        const { makhoahoc } = req.params;
        const course = await KhoaHoc.findByPk(makhoahoc);
        if (!course) return res.status(404).json({ message: 'Không tìm thấy khóa học.' });
        if (!ensureOwnerOrAdmin(req, course)) return res.status(403).json({ message: 'Không có quyền.' });

        const { tenkhoahoc, mota, matkhau } = req.body;
        if (tenkhoahoc !== undefined) course.tenkhoahoc = tenkhoahoc;
        if (mota !== undefined) course.mota = mota;
        if (matkhau !== undefined) course.matkhau = matkhau;
        await course.save();
        res.json(course);
    } catch (err) {
        console.error('updateMyCourse error:', err);
        res.status(500).json({ message: 'Lỗi server.' });
    }
};

// DELETE /api/teacher/courses/:makhoahoc - delete own course and lessons
exports.deleteMyCourse = async (req, res) => {
    try {
        const { makhoahoc } = req.params;
        const course = await KhoaHoc.findByPk(makhoahoc);
        if (!course) return res.status(404).json({ message: 'Không tìm thấy khóa học.' });
        if (!ensureOwnerOrAdmin(req, course)) return res.status(403).json({ message: 'Không có quyền.' });

        await Lesson.destroy({ where: { MaKhoaHoc: makhoahoc } });
        await course.destroy();
        res.json({ message: 'Đã xóa khóa học.' });
    } catch (err) {
        console.error('deleteMyCourse error:', err);
        res.status(500).json({ message: 'Lỗi server.' });
    }
};

// GET /api/teacher/courses/:makhoahoc/students - list enrolled students for own course
exports.getCourseStudents = async (req, res) => {
    try {
        const { makhoahoc } = req.params;
        const course = await KhoaHoc.findByPk(makhoahoc);
        if (!course) return res.status(404).json({ message: 'Không tìm thấy khóa học.' });
        if (!ensureOwnerOrAdmin(req, course)) return res.status(403).json({ message: 'Không có quyền.' });

        const enrollments = await Enrollment.findAll({
            where: { makhoahoc },
            include: [{ model: User, as: 'NguoiDung', attributes: ['manguoidung', 'hoten', 'email', 'avatar'] }]
        });
        res.json(enrollments);
    } catch (err) {
        console.error('getCourseStudents error:', err);
        res.status(500).json({ message: 'Lỗi server.' });
    }
};

// GET /api/teacher/courses/:makhoahoc/lessons - list lessons for own course
exports.getCourseLessons = async (req, res) => {
    try {
        const { makhoahoc } = req.params;
        const course = await KhoaHoc.findByPk(makhoahoc);
        if (!course) return res.status(404).json({ message: 'Không tìm thấy khóa học.' });
        if (!ensureOwnerOrAdmin(req, course)) return res.status(403).json({ message: 'Không có quyền.' });

        const lessons = await Lesson.findAll({
            where: { MaKhoaHoc: makhoahoc },
            order: [['ThuTu', 'ASC']],
            attributes: ['MaBaiHoc', 'MaKhoaHoc', 'ThuTu', 'TenBaiHoc', 'MoTa', 'ThoiLuong', 'DuongDanVideo', 'NgayTao']
        });
        res.json(lessons);
    } catch (err) {
        console.error('getCourseLessons error:', err);
        res.status(500).json({ message: 'Lỗi server.' });
    }
};

// POST /api/teacher/courses/:makhoahoc/lessons - create lesson in own course
exports.createCourseLesson = async (req, res) => {
    try {
        const { makhoahoc } = req.params;
        const { TenBaiHoc, MoTa, ThoiLuong, DuongDanVideo } = req.body;
        const course = await KhoaHoc.findByPk(makhoahoc);
        if (!course) return res.status(404).json({ message: 'Không tìm thấy khóa học.' });
        if (!ensureOwnerOrAdmin(req, course)) return res.status(403).json({ message: 'Không có quyền.' });

        // next order
        const last = await Lesson.findOne({ where: { MaKhoaHoc: makhoahoc }, order: [['ThuTu', 'DESC']], attributes: ['ThuTu'] });
        const nextOrder = (last?.ThuTu || 0) + 1;

        // new code
        const lastCode = await Lesson.findOne({ order: [['MaBaiHoc', 'DESC']], attributes: ['MaBaiHoc'] });
        let newCode = 'BH001';
        if (lastCode?.MaBaiHoc) {
            const n = parseInt(String(lastCode.MaBaiHoc).replace(/\D/g, '')) || 0;
            newCode = `BH${String(n + 1).padStart(3, '0')}`;
        }

        const lesson = await Lesson.create({
            MaBaiHoc: newCode,
            MaKhoaHoc: makhoahoc,
            ThuTu: nextOrder,
            TenBaiHoc: TenBaiHoc || 'Bài học mới',
            MoTa: MoTa || '',
            ThoiLuong: ThoiLuong || 15,
            DuongDanVideo: DuongDanVideo || null
        });
        res.status(201).json(lesson);
    } catch (err) {
        console.error('createCourseLesson error:', err);
        res.status(500).json({ message: 'Lỗi server.' });
    }
};

// PUT /api/teacher/lessons/:mabaihoc - update lesson if belongs to own course
exports.updateLesson = async (req, res) => {
    try {
        const { mabaihoc } = req.params;
        const lesson = await Lesson.findByPk(mabaihoc);
        if (!lesson) return res.status(404).json({ message: 'Không tìm thấy bài học.' });

        const course = await KhoaHoc.findByPk(lesson.MaKhoaHoc);
        if (!ensureOwnerOrAdmin(req, course)) return res.status(403).json({ message: 'Không có quyền.' });

        const { TenBaiHoc, MoTa, ThoiLuong, DuongDanVideo, ThuTu } = req.body;
        if (TenBaiHoc !== undefined) lesson.TenBaiHoc = TenBaiHoc;
        if (MoTa !== undefined) lesson.MoTa = MoTa;
        if (ThoiLuong !== undefined) lesson.ThoiLuong = ThoiLuong;
        if (DuongDanVideo !== undefined) lesson.DuongDanVideo = DuongDanVideo;
        if (ThuTu !== undefined) lesson.ThuTu = ThuTu;
        await lesson.save();
        res.json(lesson);
    } catch (err) {
        console.error('updateLesson error:', err);
        res.status(500).json({ message: 'Lỗi server.' });
    }
};

// DELETE /api/teacher/lessons/:mabaihoc - delete lesson if belongs to own course
exports.deleteLesson = async (req, res) => {
    try {
        const { mabaihoc } = req.params;
        const lesson = await Lesson.findByPk(mabaihoc);
        if (!lesson) return res.status(404).json({ message: 'Không tìm thấy bài học.' });
        const course = await KhoaHoc.findByPk(lesson.MaKhoaHoc);
        if (!ensureOwnerOrAdmin(req, course)) return res.status(403).json({ message: 'Không có quyền.' });
        await lesson.destroy();
        res.json({ message: 'Đã xóa bài học.' });
    } catch (err) {
        console.error('deleteLesson error:', err);
        res.status(500).json({ message: 'Lỗi server.' });
    }
};

// GET /api/teacher/stats - overall stats for current teacher
exports.myStats = async (req, res) => {
    try {
        const teacherId = req.user.id;
        console.log('[myStats] teacherId =', teacherId, 'req.user=', req.user);
        const courses = await KhoaHoc.findAll({ where: { manguoidung: teacherId }, attributes: ['makhoahoc', 'tenkhoahoc'] });
        try {
            const codes = courses.map(c => (c && c.makhoahoc) ? c.makhoahoc : (c && c.dataValues && c.dataValues.makhoahoc) ? c.dataValues.makhoahoc : JSON.stringify(c));
            console.log('[myStats] courses found =', courses.length, 'codes=', codes);
        } catch (e) {
            console.log('[myStats] courses found =', courses.length, ' (unable to stringify items)');
        }
        const courseIds = courses.map(c => c.makhoahoc);

        const totalCourses = courseIds.length;
        const totalLessons = courseIds.length > 0 ? await Lesson.count({ where: { MaKhoaHoc: courseIds } }) : 0;

        const enrollments = courseIds.length > 0 ? await Enrollment.findAll({ where: { makhoahoc: courseIds }, include: [{ model: User, as: 'NguoiDung', attributes: ['manguoidung', 'hoten', 'email', 'avatar'] }] }) : [];
        const totalEnrollments = enrollments.length;
        const uniqueStudentIds = Array.from(new Set(enrollments.map(e => e.manguoidung)));

        let completedEnrollments = 0;
        let incompleteEnrollments = 0;
        const studentMap = {};

        for (const e of enrollments) {
            const makhoahoc = e.makhoahoc;
            const userId = e.manguoidung;
            let percent = 0;
            try {
                const lessons = await Lesson.findAll({ where: { MaKhoaHoc: makhoahoc }, attributes: ['MaBaiHoc'] });
                const lessonIds = lessons.map(l => l.MaBaiHoc);
                const assignments = lessonIds.length > 0 ? await BaiTap.findAll({ where: { MaBaiHoc: lessonIds }, attributes: ['MaBaiTap'] }) : [];
                const assignmentIds = assignments.map(a => a.MaBaiTap);
                const total = assignmentIds.length;
                if (total > 0) {
                    const completed = await NopBaiTap.count({ where: { manguoidung: userId, MaBaiTap: assignmentIds, TrangThai: { [Op.ne]: 'deleted' } } });
                    percent = Math.round((completed / total) * 100);
                }
            } catch (err) {
                console.warn('Error computing progress for enrollment', e.makhoahoc, e.manguoidung, err && err.message);
                percent = 0;
            }
            if (percent >= 100) completedEnrollments++; else incompleteEnrollments++;

            if (!studentMap[userId]) studentMap[userId] = { manguoidung: userId, hoten: e.NguoiDung?.hoten || '', email: e.NguoiDung?.email || '', progressList: [] };
            studentMap[userId].progressList.push({ makhoahoc, percent });
        }

        const students = Object.values(studentMap).map(s => ({
            ...s,
            avgProgress: s.progressList.length ? Math.round(s.progressList.reduce((a, b) => a + b.percent, 0) / s.progressList.length) : 0
        }));

        // include teacher's course list for frontend selection
        const courseList = courses.map(c => ({ makhoahoc: c.makhoahoc, tenkhoahoc: c.tenkhoahoc }));
        res.json({ totalCourses, totalLessons, totalEnrollments, uniqueStudents: uniqueStudentIds.length, completedEnrollments, incompleteEnrollments, students, courses: courseList });
    } catch (err) {
        console.error('myStats error:', err);
        res.status(500).json({ message: 'Lỗi server khi tính thống kê giáo viên.' });
    }
};

// GET /api/teacher/courses/:makhoahoc/stats - per-course stats and per-student progress
exports.courseStats = async (req, res) => {
    try {
        const { makhoahoc } = req.params;
        const course = await KhoaHoc.findByPk(makhoahoc);
        if (!course) return res.status(404).json({ message: 'Không tìm thấy khóa học.' });
        if (!ensureOwnerOrAdmin(req, course)) return res.status(403).json({ message: 'Không có quyền.' });

        const lessons = await Lesson.findAll({ where: { MaKhoaHoc: makhoahoc }, attributes: ['MaBaiHoc'] });
        const lessonIds = lessons.map(l => l.MaBaiHoc);
        const totalLessons = lessonIds.length;

        const assignments = lessonIds.length > 0 ? await BaiTap.findAll({ where: { MaBaiHoc: lessonIds }, attributes: ['MaBaiTap'] }) : [];
        const assignmentIds = assignments.map(a => a.MaBaiTap);

        const enrollments = await Enrollment.findAll({ where: { makhoahoc }, include: [{ model: User, as: 'NguoiDung', attributes: ['manguoidung', 'hoten', 'email', 'avatar'] }] });

        const students = [];
        let completed = 0;
        for (const e of enrollments) {
            const userId = e.manguoidung;
            let percent = 0;
            try {
                const total = assignmentIds.length;
                if (total > 0) {
                    const done = await NopBaiTap.count({ where: { manguoidung: userId, MaBaiTap: assignmentIds, TrangThai: { [Op.ne]: 'deleted' } } });
                    percent = Math.round((done / total) * 100);
                }
            } catch (err) {
                console.warn('Error computing progress for student', userId, err && err.message);
                percent = 0;
            }
            if (percent >= 100) completed++;
            students.push({ manguoidung: userId, hoten: e.NguoiDung?.hoten || '', email: e.NguoiDung?.email || '', percent });
        }

        res.json({ makhoahoc, totalLessons, totalStudents: enrollments.length, completed, notCompleted: enrollments.length - completed, students });
    } catch (err) {
        console.error('courseStats error:', err);
        res.status(500).json({ message: 'Lỗi server khi tính thống kê khoá học.' });
    }
};
