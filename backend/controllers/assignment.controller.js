// File: backend/controllers/assignment.controller.js
const { BaiTap, BaiHoc, NopBaiTap, User } = require('../models');
const { Op } = require('sequelize');

// Sinh mã bài tập tự động
async function generateAssignmentCode() {
    const last = await BaiTap.findOne({
        order: [['MaBaiTap', 'DESC']],
        attributes: ['MaBaiTap']
    });
    if (!last || !last.MaBaiTap) return 'BT001';
    const num = parseInt(last.MaBaiTap.substring(2)) || 0;
    return `BT${String(num + 1).padStart(3, '0')}`;
}

// GET /api/lessons/:mabaihoc/assignments - Lấy danh sách bài tập của bài học
exports.getAssignmentsByLesson = async (req, res) => {
    try {
        const { mabaihoc } = req.params;

        const lesson = await BaiHoc.findByPk(mabaihoc);
        if (!lesson) {
            return res.status(404).json({ message: 'Không tìm thấy bài học.' });
        }

        const assignments = await BaiTap.findAll({
            where: { MaBaiHoc: mabaihoc },
            order: [["Thutu", 'ASC'], ['NgayTao', 'DESC']],
            attributes: [
                'MaBaiTap', 'MaBaiHoc', 'TenBaiTap', 'LoaiBaiTap',
                'YeuCau', 'ThoiGianLam', 'DiemToiDa', 'Thutu', 'NgayTao'
            ]
        });

        res.json(assignments);
    } catch (error) {
        console.error('Lỗi khi lấy danh sách bài tập:', error);
        res.status(500).json({ message: 'Lỗi server khi lấy danh sách bài tập.' });
    }
};

// GET /api/assignments/:mabaitap - Lấy chi tiết bài tập
exports.getAssignmentDetail = async (req, res) => {
    try {
        const { mabaitap } = req.params;

        const assignment = await BaiTap.findByPk(mabaitap, {
            include: [
                {
                    model: BaiHoc,
                    as: 'BaiHoc',
                    attributes: ['MaBaiHoc', 'TenBaiHoc', 'MaKhoaHoc']
                }
            ]
        });

        if (!assignment) {
            return res.status(404).json({ message: 'Không tìm thấy bài tập.' });
        }

        res.json(assignment);
    } catch (error) {
        console.error('Lỗi khi lấy chi tiết bài tập:', error);
        res.status(500).json({ message: 'Lỗi server khi lấy chi tiết bài tập.' });
    }
};

// POST /api/lessons/:mabaihoc/assignments - Tạo bài tập mới (Teacher only)
exports.createAssignment = async (req, res) => {
    try {
        const { mabaihoc } = req.params;
        const {
            tenbaitap, loaibaitap, yeucau, baiviet, chondapan,
            duongdan, thoigianlam, solanduoclam, diemtoida, thutu
        } = req.body;

        // Validation
        if (!tenbaitap || !loaibaitap) {
            return res.status(400).json({ message: 'Tên bài tập và loại bài tập là bắt buộc.' });
        }

        // Kiểm tra bài học tồn tại
        const lesson = await BaiHoc.findByPk(mabaihoc);
        if (!lesson) {
            return res.status(404).json({ message: 'Không tìm thấy bài học.' });
        }

        const code = await generateAssignmentCode();

        // Determine Thutu (order) for this lesson: if client provided, use it; otherwise auto-increment per lesson
        let assignedThutu = (thutu !== undefined && thutu !== null) ? thutu : null;
        if (assignedThutu === null) {
            const maxThutu = await BaiTap.max('Thutu', { where: { MaBaiHoc: mabaihoc } });
            assignedThutu = (Number.isInteger(maxThutu) ? (maxThutu + 1) : 1);
        }

        const newAssignment = await BaiTap.create({
            MaBaiTap: code,
            MaBaiHoc: mabaihoc,
            TenBaiTap: tenbaitap,
            LoaiBaiTap: loaibaitap,
            YeuCau: yeucau || '',
            BaiViet: baiviet || null,
            ChonDapAn: chondapan || null,
            DuongDan: duongdan || null,
            ThoiGianLam: thoigianlam || null,
            // SoLanDuocLam removed from schema; ignore any client-sent value
            DiemToiDa: diemtoida || 10,
            Thutu: assignedThutu,
            NgayTao: new Date()
        });

        res.status(201).json({
            message: 'Bài tập đã được tạo thành công.',
            assignment: newAssignment
        });
    } catch (error) {
        console.error('Lỗi khi tạo bài tập:', error);
        res.status(500).json({ message: 'Lỗi server khi tạo bài tập.' });
    }
};

// PUT /api/assignments/:mabaitap - Cập nhật bài tập (Teacher only)
exports.updateAssignment = async (req, res) => {
    try {
        const { mabaitap } = req.params;
        const {
            tenbaitap, loaibaitap, yeucau, baiviet, chondapan,
            duongdan, thoigianlam, solanduoclam, diemtoida, thutu
        } = req.body;

        const assignment = await BaiTap.findByPk(mabaitap);
        if (!assignment) {
            return res.status(404).json({ message: 'Không tìm thấy bài tập.' });
        }

        // Cập nhật các trường
        if (tenbaitap) assignment.TenBaiTap = tenbaitap;
        if (loaibaitap) assignment.LoaiBaiTap = loaibaitap;
        if (yeucau !== undefined) assignment.YeuCau = yeucau;
        if (baiviet !== undefined) assignment.BaiViet = baiviet;
        if (chondapan !== undefined) assignment.ChonDapAn = chondapan;
        if (duongdan !== undefined) assignment.DuongDan = duongdan;
        if (thoigianlam !== undefined) assignment.ThoiGianLam = thoigianlam;
        if (solanduoclam !== undefined) assignment.SoLanDuocLam = solanduoclam;
        if (diemtoida !== undefined) assignment.DiemToiDa = diemtoida;
        if (thutu !== undefined) assignment.Thutu = thutu;

        await assignment.save();

        res.json({
            message: 'Bài tập đã được cập nhật thành công.',
            assignment
        });
    } catch (error) {
        console.error('Lỗi khi cập nhật bài tập:', error);
        res.status(500).json({ message: 'Lỗi server khi cập nhật bài tập.' });
    }
};

// DELETE /api/assignments/:mabaitap - Xóa bài tập (Teacher only)
exports.deleteAssignment = async (req, res) => {
    try {
        const { mabaitap } = req.params;

        const assignment = await BaiTap.findByPk(mabaitap);
        if (!assignment) {
            return res.status(404).json({ message: 'Không tìm thấy bài tập.' });
        }

        // Xóa tất cả submissions của bài tập này
        await NopBaiTap.destroy({
            where: { MaBaiTap: mabaitap }
        });

        // Preserve the Thutu value before removal so we can re-order remaining assignments
        const deletedThutu = assignment.Thutu;

        await assignment.destroy();

        // If deleted item had a numeric Thutu, decrement Thutu for all assignments
        // in the same lesson that had Thutu greater than the deleted one. This
        // closes the gap so ordering remains contiguous.
        if (Number.isInteger(deletedThutu)) {
            await BaiTap.decrement('Thutu', {
                by: 1,
                where: {
                    MaBaiHoc: assignment.MaBaiHoc,
                    Thutu: { [Op.gt]: deletedThutu }
                }
            });
        }

        res.json({ message: 'Bài tập đã được xóa thành công.' });
    } catch (error) {
        console.error('Lỗi khi xóa bài tập:', error);
        res.status(500).json({ message: 'Lỗi server khi xóa bài tập.' });
    }
};
