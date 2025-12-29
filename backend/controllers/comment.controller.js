// File: backend/controllers/comment.controller.js
const { BinhLuan, User, BaiHoc, ThongBao, KhoaHoc } = require('../models');
const { Op } = require('sequelize');

// Helper to create a notification only if a similar one doesn't already exist
async function createNotifIfNotExists(userId, payload) {
    try {
        if (!userId) return null;
        const where = {
            manguoidung: userId,
            loai: payload.loai || null,
            maentitylienquan: payload.maentitylienquan || null
        };
        // Only consider notifications created within the last 5 minutes as duplicates
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
        const whereRecent = { ...where, ngaytao: { [Op.gte]: fiveMinutesAgo } };
        const existing = await ThongBao.findOne({ where: whereRecent });
        if (existing) {
            console.log('[notify] recent duplicate found, skipping for user', userId, 'type', payload.loai, 'entity', payload.maentitylienquan);
            return existing;
        }
        return await ThongBao.create(payload);
    } catch (e) {
        console.error('createNotifIfNotExists error', e);
        return null;
    }
}

// Sinh mã bình luận dạng BL001
async function generateCommentCode() {
    const last = await BinhLuan.findOne({
        order: [["MaBinhLuan", 'DESC']],
        attributes: ['MaBinhLuan']
    });
    if (!last || !last.MaBinhLuan) return 'BL001';
    const num = parseInt(last.MaBinhLuan.substring(2)) || 0;
    return `BL${String(num + 1).padStart(3, '0')}`;
}

// GET /api/lessons/:mabaihoc/comments
exports.getCommentsByLesson = async (req, res) => {
    try {
        const { mabaihoc } = req.params;
        const lesson = await BaiHoc.findByPk(mabaihoc);
        if (!lesson) return res.status(404).json({ message: 'Không tìm thấy bài học.' });

        // Fetch all comments for the lesson and build a nested tree (arbitrary depth)
        const rows = await BinhLuan.findAll({
            where: { MaBaiHoc: mabaihoc },
            order: [['NgayTao', 'ASC']],
            attributes: ['MaBinhLuan', 'MaBaiHoc', 'manguoidung', 'NoiDung', 'NgayTao', 'MaBinhLuanCha'],
            include: [
                {
                    model: User,
                    as: 'NguoiDung',
                    attributes: ['manguoidung', 'hoten', 'avatar']
                }
            ]
        });

        // Build map by id
        const map = new Map();
        const roots = [];

        rows.forEach(r => {
            const comment = r.toJSON();
            comment.Replies = [];
            map.set(comment.MaBinhLuan, comment);
        });

        // Attach to parent or root
        rows.forEach(r => {
            const c = r.toJSON();
            const id = c.MaBinhLuan;
            const parentId = c.MaBinhLuanCha;
            const node = map.get(id);
            if (parentId && map.has(parentId)) {
                map.get(parentId).Replies.push(node);
            } else {
                roots.push(node);
            }
        });

        // Return roots ordered by NgayTao desc (most recent first)
        roots.sort((a, b) => new Date(b.NgayTao) - new Date(a.NgayTao));
        res.json(roots);
    } catch (err) {
        console.error('Lỗi khi lấy bình luận:', err);
        res.status(500).json({ message: 'Lỗi server khi lấy bình luận.' });
    }
};

// POST /api/lessons/:mabaihoc/comments
exports.createComment = async (req, res) => {
    try {
        const { mabaihoc } = req.params;
        const { content, parentId } = req.body;
        const userId = req.user?.id;

        if (!userId) return res.status(401).json({ message: 'Chưa đăng nhập.' });
        if (!content || !content.trim()) return res.status(400).json({ message: 'Nội dung bình luận không được rỗng.' });

        const lesson = await BaiHoc.findByPk(mabaihoc);
        if (!lesson) return res.status(404).json({ message: 'Không tìm thấy bài học.' });

        const code = await generateCommentCode();
        const created = await BinhLuan.create({
            MaBinhLuan: code,
            MaBaiHoc: mabaihoc,
            manguoidung: userId,
            NoiDung: content.trim(),
            MaBinhLuanCha: parentId || null,
            NgayTao: new Date()
        });

        // Lấy lại kèm thông tin user
        const withUser = await BinhLuan.findByPk(code, {
            attributes: ['MaBinhLuan', 'MaBaiHoc', 'manguoidung', 'NoiDung', 'NgayTao', 'MaBinhLuanCha'],
            include: [{ model: User, as: 'NguoiDung', attributes: ['manguoidung', 'hoten', 'avatar'] }]
        });

        // Create notifications:
        try {
            const commenterId = userId;
            const notifiedUserIds = new Set();

            // If this is a reply to another comment, notify the parent comment author
            if (parentId) {
                try {
                    const parent = await BinhLuan.findByPk(parentId);
                    if (parent && parent.manguoidung && parent.manguoidung !== commenterId) {
                        const code2 = 'TB' + Date.now().toString().slice(-8);
                        const msg2 = `Có phản hồi cho bình luận của bạn.`;
                        console.log('[notify] create reply notification for comment owner:', parent.manguoidung);
                        // Build public lesson path; include course id when available so frontend route matches
                        let replyPath = `/lessons/${mabaihoc}`;
                        try {
                            const lessonWithCourse = await BaiHoc.findByPk(mabaihoc, { include: [{ model: KhoaHoc, as: 'KhoaHoc', attributes: ['MaKhoaHoc', 'makhoahoc'] }] });
                            const maKhoaHoc = lessonWithCourse?.KhoaHoc?.MaKhoaHoc || lessonWithCourse?.KhoaHoc?.makhoahoc || null;
                            if (maKhoaHoc) replyPath = `/courses/${maKhoaHoc}/lessons/${mabaihoc}`;
                        } catch (e) { /* ignore */ }
                        const n1 = await createNotifIfNotExists(parent.manguoidung, { MaThongBao: code2, manguoidung: parent.manguoidung, loai: 'reply', noidung: msg2, maentitylienquan: parent.MaBinhLuan, loaientity: 'comment', duongdan: replyPath });
                        console.log('[notify] created reply notification id:', n1 && (n1.MaThongBao || n1.mathongbao));
                        if (n1) notifiedUserIds.add(String(parent.manguoidung));
                    }
                } catch (e) { console.error('Failed to notify parent comment owner:', e); }
            }

            // Notify course author/teacher about new comment on lesson
            try {
                const lesson = await BaiHoc.findByPk(mabaihoc, { include: [{ model: KhoaHoc, as: 'KhoaHoc', include: [{ model: User, as: 'NguoiTao', attributes: ['manguoidung'] }] }] });
                let teacherId = null;
                if (lesson && lesson.KhoaHoc && lesson.KhoaHoc.NguoiTao) teacherId = lesson.KhoaHoc.NguoiTao.manguoidung;
                if (teacherId && teacherId !== commenterId) {
                    const code3 = 'TB' + Date.now().toString().slice(-8);
                    // If this new post is a reply to an existing comment, notify teacher as a reply notification
                    let msg3 = `Có bình luận mới trong bài học: ${lesson.TenBaiHoc || ''}`;
                    let loaiNotif = 'comment';
                    let relatedEntity = withUser.MaBinhLuan;
                    if (parentId) {
                        msg3 = `Có phản hồi cho một bình luận trong bài học: ${lesson.TenBaiHoc || ''}`;
                        loaiNotif = 'reply';
                        relatedEntity = parentId || withUser.MaBinhLuan;
                    }
                    // Build public lesson detail path so teacher clicking goes to lesson detail
                    let path = `/lessons/${mabaihoc}`;
                    try {
                        const maBaiHoc = lesson?.MaBaiHoc || lesson?.mabaihoc || mabaihoc;
                        const maKhoaHoc = lesson?.KhoaHoc?.MaKhoaHoc || lesson?.KhoaHoc?.makhoahoc || null;
                        if (maKhoaHoc && maBaiHoc) {
                            path = `/courses/${maKhoaHoc}/lessons/${maBaiHoc}`;
                        }
                    } catch (e) { /* ignore */ }
                    // If we already notified this user (e.g., parent is the same as teacher), skip duplicate
                    if (!notifiedUserIds.has(String(teacherId))) {
                        const n3 = await createNotifIfNotExists(teacherId, { MaThongBao: code3, manguoidung: teacherId, loai: loaiNotif, noidung: msg3, maentitylienquan: relatedEntity, loaientity: 'comment', duongdan: path });
                        if (n3) notifiedUserIds.add(String(teacherId));
                    } else {
                        console.log('[notify] skipping teacher notification because user already notified:', teacherId);
                    }
                }
            } catch (e) { console.error('Failed to notify lesson teacher:', e); }
        } catch (e) {
            console.error('Failed to create notifications for comment:', e);
        }

        res.status(201).json(withUser);
    } catch (err) {
        console.error('Lỗi khi tạo bình luận:', err);
        res.status(500).json({ message: 'Lỗi server khi tạo bình luận.' });
    }
};

// DELETE /api/lessons/:mabaihoc/comments/:mabinhluan
exports.deleteComment = async (req, res) => {
    try {
        const { mabaihoc, mabinhluan } = req.params;
        const userId = req.user?.id;
        if (!userId) return res.status(401).json({ message: 'Chưa đăng nhập.' });

        const comment = await BinhLuan.findByPk(mabinhluan);
        if (!comment) return res.status(404).json({ message: 'Không tìm thấy bình luận.' });

        // Allow delete if owner or teacher/admin (role 2 or 3)
        const role = req.user?.role;
        const isTeacher = (typeof role === 'number' && (role === 2 || role === 3)) || (typeof role === 'string' && (role.includes('teacher') || role.includes('admin')));
        if (String(comment.manguoidung) !== String(userId) && !isTeacher) return res.status(403).json({ message: 'Không có quyền xóa bình luận.' });

        await comment.destroy();
        res.json({ message: 'Đã xóa bình luận.' });
    } catch (err) {
        console.error('Lỗi khi xóa bình luận:', err);
        res.status(500).json({ message: 'Lỗi server khi xóa bình luận.' });
    }
};
