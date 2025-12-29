// File: backend/controllers/lesson.controller.js
const { BaiHoc, KhoaHoc } = require('../models');

// [Hàm 1]: Lấy tất cả bài học của một khóa học
const getLessonsByCourse = async (req, res) => {
    try {
        const { makhoahoc } = req.params;

        // Kiểm tra khóa học có tồn tại
        const course = await KhoaHoc.findByPk(makhoahoc);
        if (!course) {
            return res.status(404).json({ message: 'Không tìm thấy khóa học.' });
        }

        // Lấy danh sách bài học
        const lessons = await BaiHoc.findAll({
            where: { makhoahoc },
            order: [['thutu', 'ASC']],
            attributes: ['mabaihoc', 'makhoahoc', 'thutu', 'tenbaihoc', 'mota', 'thoiluong', 'duongdanvideo', 'ngaytao']
        });

        res.status(200).json(lessons);
    } catch (error) {
        console.error('Lỗi khi lấy danh sách bài học:', error);
        res.status(500).json({ message: 'Lỗi server khi lấy danh sách bài học.' });
    }
};

// [Hàm 2]: Lấy chi tiết một bài học
const getLessonDetail = async (req, res) => {
    try {
        const { mabaihoc } = req.params;

        const lesson = await BaiHoc.findByPk(mabaihoc, {
            attributes: ['MaBaiHoc', 'MaKhoaHoc', 'ThuTu', 'TenBaiHoc', 'MoTa', 'ThoiLuong', 'DuongDanVideo', 'NgayTao']
        });

        if (!lesson) {
            return res.status(404).json({ message: 'Không tìm thấy bài học.' });
        }

        res.status(200).json(lesson);
    } catch (error) {
        console.error('Lỗi khi lấy chi tiết bài học:', error);
        res.status(500).json({ message: 'Lỗi server khi lấy chi tiết bài học.', errorDetail: error.message });
    }
};

// [Hàm 3]: Tạo bài học mới
const createLesson = async (req, res) => {
    try {
        const { makhoahoc, tenbaihoc, mota, thoiluong, duongdanvideo } = req.body;

        // Validation
        if (!makhoahoc || !tenbaihoc) {
            return res.status(400).json({ message: 'Mã khóa học và tên bài học là bắt buộc.' });
        }

        // Kiểm tra khóa học có tồn tại
        const course = await KhoaHoc.findByPk(makhoahoc);
        if (!course) {
            return res.status(404).json({ message: 'Không tìm thấy khóa học.' });
        }

        // Lấy thứ tự bài học tiếp theo
        const lastLesson = await BaiHoc.findOne({
            where: { makhoahoc },
            order: [['thutu', 'DESC']],
            attributes: ['thutu']
        });
        const nextOrder = (lastLesson?.thutu || 0) + 1;

        // Tạo mã bài học tự động (ví dụ: BH-001, BH-002, ...)
        const lastBaiHoc = await BaiHoc.findOne({
            order: [['mabaihoc', 'DESC']],
            attributes: ['mabaihoc']
        });
        let newBaiHocCode = 'BH001';
        if (lastBaiHoc && lastBaiHoc.mabaihoc) {
            const lastNumber = parseInt(lastBaiHoc.mabaihoc.substring(2)) || 0;
            newBaiHocCode = `BH${String(lastNumber + 1).padStart(3, '0')}`;
        }

        // Tạo bài học
        const newLesson = await BaiHoc.create({
            mabaihoc: newBaiHocCode,
            makhoahoc,
            thutu: nextOrder,
            tenbaihoc,
            mota: mota || '',
            thoiluong: thoiluong || 15,
            duongdanvideo: duongdanvideo || null,
            ngaytao: new Date()
        });

        res.status(201).json({
            message: 'Bài học đã được tạo thành công.',
            lesson: newLesson
        });
    } catch (error) {
        console.error('Lỗi khi tạo bài học:', error);
        res.status(500).json({ message: 'Lỗi server khi tạo bài học.' });
    }
};

// [Hàm 4]: Cập nhật bài học
const updateLesson = async (req, res) => {
    try {
        const { mabaihoc } = req.params;
        const { tenbaihoc, mota, thoiluong, duongdanvideo, thutu } = req.body;

        // Tìm bài học
        const lesson = await BaiHoc.findByPk(mabaihoc);
        if (!lesson) {
            return res.status(404).json({ message: 'Không tìm thấy bài học.' });
        }

        // Cập nhật
        if (tenbaihoc) lesson.tenbaihoc = tenbaihoc;
        if (mota !== undefined) lesson.mota = mota;
        if (thoiluong !== undefined) lesson.thoiluong = thoiluong;
        if (duongdanvideo !== undefined) lesson.duongdanvideo = duongdanvideo;
        if (thutu !== undefined) lesson.thutu = thutu;

        await lesson.save();

        res.status(200).json({
            message: 'Bài học đã được cập nhật thành công.',
            lesson
        });
    } catch (error) {
        console.error('Lỗi khi cập nhật bài học:', error);
        res.status(500).json({ message: 'Lỗi server khi cập nhật bài học.' });
    }
};

// [Hàm 5]: Xóa bài học
const deleteLesson = async (req, res) => {
    try {
        const { mabaihoc } = req.params;

        // Tìm bài học
        const lesson = await BaiHoc.findByPk(mabaihoc);
        if (!lesson) {
            return res.status(404).json({ message: 'Không tìm thấy bài học.' });
        }

        // Xóa bài học
        await lesson.destroy();

        res.status(200).json({ message: 'Bài học đã được xóa thành công.' });
    } catch (error) {
        console.error('Lỗi khi xóa bài học:', error);
        res.status(500).json({ message: 'Lỗi server khi xóa bài học.' });
    }
};

// Xuất tất cả các hàm
module.exports = {
    getLessonsByCourse,
    getLessonDetail,
    createLesson,
    updateLesson,
    deleteLesson
};
