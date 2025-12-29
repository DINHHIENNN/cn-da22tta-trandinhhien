// File: backend/controllers/enrollment.controller.js
const { Enrollment, KhoaHoc, User, Lesson, BaiTap, NopBaiTap } = require('../models');
const { sequelize } = require('../config/db');
const { Op } = require('sequelize');

// [Hàm 1]: Đăng ký khóa học
const enrollCourse = async (req, res) => {
    try {
        const { manguoidung, makhoahoc } = req.body;

        // Validation
        if (!manguoidung || !makhoahoc) {
            return res.status(400).json({ message: 'Mã người dùng và mã khóa học là bắt buộc.' });
        }

        // Kiểm tra người dùng có tồn tại
        const user = await User.findByPk(manguoidung);
        if (!user) {
            return res.status(404).json({ message: 'Không tìm thấy người dùng.' });
        }

        // Kiểm tra khóa học có tồn tại
        const course = await KhoaHoc.findByPk(makhoahoc);
        if (!course) {
            return res.status(404).json({ message: 'Không tìm thấy khóa học.' });
        }

        // Kiểm tra đã đăng ký chưa
        const existing = await Enrollment.findOne({
            where: { manguoidung, makhoahoc }
        });

        if (existing) {
            return res.status(409).json({ message: 'Người dùng đã đăng ký khóa học này.' });
        }

        // Tạo enrollment
        // Generate MaKHDDK with incremental numeric suffix using prefix 'DK00'
        // Use the Sequelize model (DB-agnostic) instead of raw quoted SQL
        const generateMaKHDDK = async () => {
            const last = await Enrollment.findOne({
                where: { makhddk: { [Op.like]: 'DK00%' } },
                order: [['makhddk', 'DESC']],
                attributes: ['makhddk']
            });

            let nextNum = 1;
            if (last && last.makhddk) {
                const lastCode = last.makhddk;
                const numStr = lastCode.replace(/^DK00/, '');
                const num = parseInt(numStr, 10);
                if (!isNaN(num)) nextNum = num + 1;
            }
            return `DK00${nextNum}`;
        };

        const maKHDDK = await generateMaKHDDK();

        const enrollment = await Enrollment.create({
            makhddk: maKHDDK,
            manguoidung,
            makhoahoc,
            trangthai: 'Enrolled',
            ngaydangky: new Date(),
            tiendobaihoc: 0
        });

        res.status(201).json({
            message: 'Đã đăng ký khóa học thành công.',
            enrollment
        });
    } catch (error) {
        console.error('Lỗi khi đăng ký khóa học:', error);
        res.status(500).json({ message: 'Lỗi server khi đăng ký khóa học.' });
    }
};

// [Hàm 2]: Lấy danh sách khóa học của một người dùng
const getEnrolledCourses = async (req, res) => {
    try {
        const { manguoidung } = req.params;
        console.log('[getEnrolledCourses] manguoidung:', manguoidung);

        // Kiểm tra người dùng có tồn tại
        const user = await User.findByPk(manguoidung);
        console.log('[getEnrolledCourses] user found:', !!user);
        if (!user) {
            return res.status(404).json({ message: 'Không tìm thấy người dùng.' });
        }

        // Lấy danh sách khóa học mà người dùng đã đăng ký
        const enrollments = await Enrollment.findAll({
            where: { manguoidung },
            include: [
                {
                    model: KhoaHoc,
                    as: 'KhoaHoc',
                    attributes: ['makhoahoc', 'tenkhoahoc', 'mota', 'manguoidung', 'ngaytao']
                }
            ]
        });

        // Tính tiến độ cho mỗi enrollment: percent = completedAssignments / totalAssignments * 100
        for (const e of enrollments) {
            try {
                const makhoahoc = e.makhoahoc || e.makhoahoc || e.dataValues?.makhoahoc || e.KhoaHoc?.makhoahoc || (e.KhoaHoc && e.KhoaHoc.makhoahoc);
                const userId = manguoidung;

                // Lấy các bài học của khóa học
                const lessons = await Lesson.findAll({ where: { MaKhoaHoc: makhoahoc }, attributes: ['MaBaiHoc'] });
                const lessonIds = lessons.map(l => l.MaBaiHoc);

                // Lấy các bài tập trong các bài học đó
                const assignments = await BaiTap.findAll({ where: { MaBaiHoc: { [Op.in]: lessonIds } }, attributes: ['MaBaiTap'] });
                const assignmentIds = assignments.map(a => a.MaBaiTap);

                const total = assignmentIds.length;
                let completed = 0;
                if (total > 0) {
                    completed = await NopBaiTap.count({ where: { manguoidung: userId, MaBaiTap: { [Op.in]: assignmentIds }, TrangThai: { [Op.ne]: 'deleted' } } });
                }

                const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
                // Attach to dataValues so Sequelize -> JSON includes it
                e.dataValues = e.dataValues || {};
                e.dataValues.tiendobaihoc = percent;
            } catch (innerErr) {
                console.warn('Failed to compute progress for enrollment', e.makhoahoc, innerErr && innerErr.message);
                e.dataValues = e.dataValues || {};
                e.dataValues.tiendobaihoc = 0;
            }
        }

        console.log('[getEnrolledCourses] enrollments count:', enrollments.length);
        res.status(200).json(enrollments);
    } catch (error) {
        console.error('Lỗi khi lấy danh sách khóa học đã đăng ký:', error);
        res.status(500).json({ message: 'Lỗi server khi lấy danh sách khóa học đã đăng ký.', error: error.message });
    }
};

// [Hàm 3]: Lấy thông tin enrollment
const getEnrollmentDetail = async (req, res) => {
    try {
        const { manguoidung, makhoahoc } = req.params;

        const enrollment = await Enrollment.findOne({
            where: { manguoidung, makhoahoc },
            include: [
                {
                    model: KhoaHoc,
                    as: 'KhoaHoc',
                    attributes: ['makhoahoc', 'tenkhoahoc', 'mota']
                },
                {
                    model: User,
                    as: 'NguoiDung',
                    attributes: ['manguoidung', 'hoten', 'email']
                }
            ]
        });

        if (!enrollment) {
            return res.status(404).json({ message: 'Không tìm thấy đăng ký khóa học.' });
        }

        res.status(200).json(enrollment);
    } catch (error) {
        console.error('Lỗi khi lấy thông tin đăng ký:', error);
        res.status(500).json({ message: 'Lỗi server khi lấy thông tin đăng ký.' });
    }
};

// [Hàm 4]: Cập nhật trạng thái enrollment
const updateEnrollmentStatus = async (req, res) => {
    try {
        const { manguoidung, makhoahoc } = req.params;
        const { trangthai, tiendobaihoc } = req.body;

        // Tìm enrollment
        const enrollment = await Enrollment.findOne({
            where: { manguoidung, makhoahoc }
        });

        if (!enrollment) {
            return res.status(404).json({ message: 'Không tìm thấy đăng ký khóa học.' });
        }

        // Cập nhật
        if (trangthai) enrollment.trangthai = trangthai;
        if (tiendobaihoc !== undefined) enrollment.tiendobaihoc = tiendobaihoc;

        await enrollment.save();

        res.status(200).json({
            message: 'Cập nhật đăng ký khóa học thành công.',
            enrollment
        });
    } catch (error) {
        console.error('Lỗi khi cập nhật đăng ký:', error);
        res.status(500).json({ message: 'Lỗi server khi cập nhật đăng ký.' });
    }
};

// [Hàm 5]: Hủy đăng ký khóa học
const unenrollCourse = async (req, res) => {
    try {
        const { manguoidung, makhoahoc } = req.params;

        // Tìm enrollment
        const enrollment = await Enrollment.findOne({
            where: { manguoidung, makhoahoc }
        });

        if (!enrollment) {
            return res.status(404).json({ message: 'Không tìm thấy đăng ký khóa học.' });
        }

        // Xóa enrollment
        await enrollment.destroy();

        res.status(200).json({ message: 'Hủy đăng ký khóa học thành công.' });
    } catch (error) {
        console.error('Lỗi khi hủy đăng ký:', error);
        res.status(500).json({ message: 'Lỗi server khi hủy đăng ký.' });
    }
};

// [Hàm 6]: Lấy danh sách người dùng đã đăng ký một khóa học
const getCoursEnrollments = async (req, res) => {
    try {
        const { makhoahoc } = req.params;

        // Kiểm tra khóa học có tồn tại
        const course = await KhoaHoc.findByPk(makhoahoc);
        if (!course) {
            return res.status(404).json({ message: 'Không tìm thấy khóa học.' });
        }

        // Lấy danh sách enrollment
        const enrollments = await Enrollment.findAll({
            where: { makhoahoc },
            include: [
                {
                    model: User,
                    as: 'NguoiDung',
                    attributes: ['manguoidung', 'hoten', 'email', 'avatar']
                }
            ]
        });

        res.status(200).json(enrollments);
    } catch (error) {
        console.error('Lỗi khi lấy danh sách enrollment:', error);
        res.status(500).json({ message: 'Lỗi server khi lấy danh sách enrollment.' });
    }
};

// Xuất tất cả các hàm
module.exports = {
    enrollCourse,
    getEnrolledCourses,
    getEnrollmentDetail,
    updateEnrollmentStatus,
    unenrollCourse,
    getCoursEnrollments
};
