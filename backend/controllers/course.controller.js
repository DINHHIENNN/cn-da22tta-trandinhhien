// File: backend/controllers/course.controller.js
// Chú ý: ../models/index.js export: KhoaHoc (Course), BaiHoc (Lesson), User, Enrollment
// Dùng đúng alias đã khai báo trong models/index.js
const { KhoaHoc, User, Lesson, Enrollment, BaiTap, NopBaiTap } = require('../models');
const { Op } = require('sequelize');

// [Hàm 1]: Lấy tất cả khóa học
const getCourses = async (req, res) => {
    try {
        // Sử dụng KhoaHoc.findAll() để lấy danh sách
        const courses = await KhoaHoc.findAll({
            // QUAN TRỌNG: Thêm include để lấy thông tin Giảng viên (User)
            include: [
                {
                    model: User,
                    as: 'NguoiTao', // Phải khớp với alias trong index.js
                    // FIX: Đổi 'HoTen' thành 'hoten' và 'MaNguoiDung' thành 'manguoidung' cho PostgreSQL
                    attributes: ['manguoidung', 'hoten'],
                    required: false // LEFT JOIN: vẫn lấy khóa học nếu không tìm thấy người tạo
                }
            ],
            // Chỉ định rõ các thuộc tính muốn lấy từ bảng KhoaHoc
            attributes: [
                'makhoahoc', // Chữ thường (đã sửa)
                'tenkhoahoc', // FIX: Đổi 'TenKhoaHoc' thành 'tenkhoahoc'
                'mota',       // FIX: Đổi 'MoTa' thành 'mota'
                'manguoidung' // Chữ thường
            ],
        });
        res.status(200).json(courses);
    } catch (error) {
        console.error("Lỗi khi lấy danh sách khóa học (500):", error);
        res.status(500).json({ message: 'Lỗi server khi lấy khóa học.' });
    }
};

// [Hàm 2]: Lấy chi tiết khóa học và các bài học liên quan
const getCourseDetail = async (req, res) => {
    try {
        const { makhoahoc } = req.params; // Lấy mã khóa học từ URL parameter (ví dụ: /courses/KH001)

        // Sử dụng findByPk để tìm khóa học theo Primary Key (makhoahoc)
        const course = await KhoaHoc.findByPk(makhoahoc, {
            // Kéo theo Bài Học và Người Tạo
            include: [
                {
                    model: Lesson,
                    as: 'BaiHocs', // alias khớp với models/index.js
                    // Dùng tên thuộc tính trong Model Lesson (PascalCase) để Sequelize map đúng cột
                    attributes: ['MaBaiHoc', 'ThuTu', 'TenBaiHoc', 'MoTa', 'ThoiLuong', 'DuongDanVideo'],
                },
                {
                    model: User,
                    as: 'NguoiTao',
                    attributes: ['manguoidung', 'hoten', 'email', 'avatar'],
                }
            ],
            // Sắp xếp bài học theo thutu
            order: [[{ model: Lesson, as: 'BaiHocs' }, 'ThuTu', 'ASC']],
            // FIX: Đảm bảo các thuộc tính chính của Khóa học cũng là chữ thường
            attributes: [
                'makhoahoc',
                'tenkhoahoc',
                'mota',
                'ngaytao',
                'manguoidung',
                'matkhau'
            ]
        });

        if (!course) {
            return res.status(404).json({ message: 'Không tìm thấy khóa học.' });
        }

        res.json(course);
    } catch (error) {
        console.error('Lỗi khi lấy chi tiết khóa học:', error);
        res.status(500).json({ message: 'Lỗi server khi lấy chi tiết khóa học.', error: error.message });
    }
};

// [Hàm 3]: Tạo khóa học mới
const createCourse = async (req, res) => {
    try {
        const { tenkhoahoc, mota, manguoidung, matkhau } = req.body;

        // Validation
        if (!tenkhoahoc || !manguoidung) {
            return res.status(400).json({ message: 'Tên khóa học và mã người dùng là bắt buộc.' });
        }

        // Kiểm tra người dùng có tồn tại
        const user = await User.findByPk(manguoidung);
        if (!user) {
            return res.status(404).json({ message: 'Người dùng không tồn tại.' });
        }

        // Tạo mã khóa học tự động (ví dụ: KH-001, KH-002, ...)
        const lastCourse = await KhoaHoc.findOne({
            order: [['makhoahoc', 'DESC']],
            attributes: ['makhoahoc']
        });
        let newCourseCode = 'KH001';
        if (lastCourse && lastCourse.makhoahoc) {
            const lastNumber = parseInt(lastCourse.makhoahoc.substring(2)) || 0;
            newCourseCode = `KH${String(lastNumber + 1).padStart(3, '0')}`;
        }

        // Tạo khóa học
        const newCourse = await KhoaHoc.create({
            makhoahoc: newCourseCode,
            tenkhoahoc,
            mota: mota || '',
            manguoidung,
            matkhau: matkhau || null,
            ngaytao: new Date()
        });

        res.status(201).json({
            message: 'Khóa học đã được tạo thành công.',
            course: newCourse
        });
    } catch (error) {
        console.error('Lỗi khi tạo khóa học:', error);
        res.status(500).json({ message: 'Lỗi server khi tạo khóa học.' });
    }
};

// [Hàm 4]: Cập nhật khóa học
const updateCourse = async (req, res) => {
    try {
        const { makhoahoc } = req.params;
        const { tenkhoahoc, mota, matkhau } = req.body;

        // Tìm khóa học
        const course = await KhoaHoc.findByPk(makhoahoc);
        if (!course) {
            return res.status(404).json({ message: 'Không tìm thấy khóa học.' });
        }

        // Cập nhật
        if (tenkhoahoc) course.tenkhoahoc = tenkhoahoc;
        if (mota !== undefined) course.mota = mota;
        if (matkhau !== undefined) course.matkhau = matkhau;

        await course.save();

        res.status(200).json({
            message: 'Khóa học đã được cập nhật thành công.',
            course
        });
    } catch (error) {
        console.error('Lỗi khi cập nhật khóa học:', error);
        res.status(500).json({ message: 'Lỗi server khi cập nhật khóa học.' });
    }
};

// [Hàm 5]: Xóa khóa học
const deleteCourse = async (req, res) => {
    try {
        const { makhoahoc } = req.params;

        // Tìm khóa học
        const course = await KhoaHoc.findByPk(makhoahoc);
        if (!course) {
            return res.status(404).json({ message: 'Không tìm thấy khóa học.' });
        }

        // Xóa tất cả bài học liên quan (cascade delete)
        await Lesson.destroy({ where: { makhoahoc } });

        // Xóa khóa học
        await course.destroy();

        res.status(200).json({ message: 'Khóa học đã được xóa thành công.' });
    } catch (error) {
        console.error('Lỗi khi xóa khóa học:', error);
        res.status(500).json({ message: 'Lỗi server khi xóa khóa học.' });
    }
};

// Xuất tất cả các hàm để Router có thể sử dụng
module.exports = {
    getCourses,
    getCourseDetail,
    createCourse,
    updateCourse,
    deleteCourse
};

// GET /api/courses/:makhoahoc/progress?uid=...
const getCourseProgress = async (req, res) => {
    try {
        const { makhoahoc } = req.params;
        const uid = req.query.uid || req.user?.id;

        // find lessons in course
        const lessons = await Lesson.findAll({ where: { MaKhoaHoc: makhoahoc }, attributes: ['MaBaiHoc'] });
        const lessonIds = lessons.map(l => l.MaBaiHoc);
        if (!lessonIds.length) return res.json({ totalAssignments: 0, completedAssignments: 0, percent: 0 });

        // find all assignments for those lessons
        const assignments = await BaiTap.findAll({ where: { MaBaiHoc: { [Op.in]: lessonIds } }, attributes: ['MaBaiTap'] });
        const assignmentIds = assignments.map(a => a.MaBaiTap);
        const total = assignmentIds.length;

        let completed = 0;
        if (uid && assignmentIds.length) {
            completed = await NopBaiTap.count({ where: { MaNguoiDung: uid, MaBaiTap: { [Op.in]: assignmentIds }, TrangThai: { [Op.ne]: 'deleted' } } });
        }

        const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
        return res.json({ totalAssignments: total, completedAssignments: completed, percent });
    } catch (err) {
        console.error('Error getting course progress:', err);
        return res.status(500).json({ message: 'Lỗi khi lấy tiến độ khoá học.' });
    }
};

// GET /api/courses/:makhoahoc/progress/all  -- teacher view: progress for all enrolled users
const getCourseProgressAll = async (req, res) => {
    try {
        const { makhoahoc } = req.params;
        // find enrolled records
        const enrollments = await Enrollment.findAll({ where: { MaKhoaHoc: makhoahoc } });
        const users = enrollments.map(e => e.MaNguoiDung);

        // lessons & assignments
        const lessons = await Lesson.findAll({ where: { MaKhoaHoc: makhoahoc }, attributes: ['MaBaiHoc'] });
        const lessonIds = lessons.map(l => l.MaBaiHoc);
        const assignments = await BaiTap.findAll({ where: { MaBaiHoc: { [Op.in]: lessonIds } }, attributes: ['MaBaiTap'] });
        const assignmentIds = assignments.map(a => a.MaBaiTap);
        const total = assignmentIds.length;

        const results = [];
        for (const u of users) {
            let completed = 0;
            if (assignmentIds.length) {
                completed = await NopBaiTap.count({ where: { MaNguoiDung: u, MaBaiTap: { [Op.in]: assignmentIds }, TrangThai: { [Op.ne]: 'deleted' } } });
            }
            const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
            results.push({ manguoidung: u, completed, total, percent });
        }

        return res.json({ totalAssignments: total, perUser: results });
    } catch (err) {
        console.error('Error getting course progress for all:', err);
        return res.status(500).json({ message: 'Lỗi khi lấy tiến độ cho khóa học.' });
    }
};

// POST /api/courses/:makhoahoc/progress/complete
const completeAssignment = async (req, res) => {
    try {
        const { makhoahoc } = req.params;
        const { MaBaiTap } = req.body;
        const uid = req.user?.id;

        if (!MaBaiTap) return res.status(400).json({ message: 'MaBaiTap là bắt buộc.' });
        if (!uid) return res.status(401).json({ message: 'Unauthorized' });

        // ensure assignment belongs to course
        const assignment = await BaiTap.findByPk(MaBaiTap);
        if (!assignment) return res.status(404).json({ message: 'Không tìm thấy bài tập.' });

        // create or update submission record
        let submission = await NopBaiTap.findOne({ where: { MaBaiTap, manguoidung: uid } });
        const now = new Date();
        if (!submission) {
            const code = 'NB' + Date.now();
            submission = await NopBaiTap.create({ MaNopBaiTap: code, MaBaiTap, manguoidung: uid, ThoiGianNop: now, TrangThai: 'submitted' });
        } else {
            submission.TrangThai = 'submitted';
            submission.ThoiGianNop = now;
            await submission.save();
        }

        return res.json({ message: 'Đã đánh dấu hoàn thành.', submission });
    } catch (err) {
        console.error('Error completing assignment:', err);
        return res.status(500).json({ message: 'Lỗi khi đánh dấu hoàn thành.' });
    }
};

// export
module.exports.getCourseProgress = getCourseProgress;
module.exports.getCourseProgressAll = getCourseProgressAll;
module.exports.completeAssignment = completeAssignment;
