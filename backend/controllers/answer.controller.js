const { GiaiDapBaiTap, User, ThongBao, BaiTap: Assignment, BaiHoc: LessonModel, KhoaHoc } = require('../models');
const { Op } = require('sequelize');

// Helper to create a notification only if a similar one doesn't already exist (recent window)
async function createNotifIfNotExistsAnswer(userId, payload) {
    try {
        if (!userId) return null;
        const where = {
            manguoidung: userId,
            loai: payload.loai || null,
            maentitylienquan: payload.maentitylienquan || null
        };
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
        const whereRecent = { ...where, ngaytao: { [Op.gte]: fiveMinutesAgo } };
        const existing = await ThongBao.findOne({ where: whereRecent });
        if (existing) {
            console.log('[notify] recent duplicate found (answer), skipping for user', userId, 'type', payload.loai, 'entity', payload.maentitylienquan);
            return existing;
        }
        return await ThongBao.create(payload);
    } catch (e) {
        console.error('createNotifIfNotExistsAnswer error', e);
        return null;
    }
}

// Helper to generate a short code for MaGiaiDap
async function generateAnswerCode() {
    const last = await GiaiDapBaiTap.findOne({ order: [['MaGiaiDap', 'DESC']], attributes: ['MaGiaiDap'] });
    if (!last || !last.MaGiaiDap) return 'GD001';
    const num = parseInt(last.MaGiaiDap.replace(/\D+/g, '')) || 0;
    return `GD${String(num + 1).padStart(3, '0')}`;
}

exports.getAnswersByAssignment = async (req, res) => {
    try {
        const { mabaitap } = req.params;
        const answers = await GiaiDapBaiTap.findAll({
            where: { MaBaiTap: mabaitap },
            order: [['NgayTao', 'DESC']],
            include: [{ model: User, as: 'NguoiDung', attributes: ['manguoidung', 'hoten', 'avatar'] }]
        });
        res.json(answers);
    } catch (err) {
        console.error('Lỗi khi lấy giải đáp:', err);
        res.status(500).json({ message: 'Lỗi server khi lấy giải đáp.' });
    }
};

exports.postAnswer = async (req, res) => {
    try {
        const { mabaitap } = req.params;
        const { content, parentId } = req.body;
        const userId = req.user?.id || null;
        if (!userId) return res.status(401).json({ message: 'Unauthorized' });
        if (!content || !content.trim()) return res.status(400).json({ message: 'Nội dung không được rỗng.' });

        const code = await generateAnswerCode();
        const created = await GiaiDapBaiTap.create({
            MaGiaiDap: code,
            MaBaiTap: mabaitap,
            MaGiaiDapGoc: parentId || null,
            manguoidung: userId,
            NoiDung: content.trim(),
            NgayTao: new Date()
        });

        const withUser = await GiaiDapBaiTap.findByPk(created.MaGiaiDap, { include: [{ model: User, as: 'NguoiDung', attributes: ['manguoidung', 'hoten', 'avatar'] }] });
        // Notify parent answer owner (if replying) and the assignment teacher
        try {
            const notifiedUserIds = new Set();

            if (parentId) {
                try {
                    const parent = await GiaiDapBaiTap.findByPk(parentId);
                    if (parent && parent.manguoidung && parent.manguoidung !== userId) {
                        const code2 = 'TB' + Date.now().toString().slice(-8);
                        const msg2 = `Có phản hồi cho bình luận của bạn.`;
                        console.log('[notify] create reply notif for answer owner:', parent.manguoidung);
                        const replyPath = `/assignments/${mabaitap}`;
                        const n2 = await createNotifIfNotExistsAnswer(parent.manguoidung, { MaThongBao: code2, manguoidung: parent.manguoidung, loai: 'reply', noidung: msg2, maentitylienquan: parent.MaGiaiDap, loaientity: 'answer', duongdan: replyPath });
                        console.log('[notify] created reply notif id:', n2 && (n2.MaThongBao || n2.mathongbao));
                        if (n2) notifiedUserIds.add(String(parent.manguoidung));
                    }
                } catch (e) { console.error('Failed to notify parent answer owner:', e); }
            }

            // Notify teacher/author of course that a new answer/comment was posted for assignment
            try {
                const fullAssignment = await Assignment.findByPk(mabaitap, { include: [{ model: LessonModel, as: 'BaiHoc', include: [{ model: KhoaHoc, as: 'KhoaHoc', include: [{ model: User, as: 'NguoiTao', attributes: ['manguoidung'] }] }] }] });
                let teacherId = null;
                if (fullAssignment && fullAssignment.BaiHoc && fullAssignment.BaiHoc.KhoaHoc && fullAssignment.BaiHoc.KhoaHoc.NguoiTao) {
                    teacherId = fullAssignment.BaiHoc.KhoaHoc.NguoiTao.manguoidung;
                }
                if (teacherId && teacherId !== userId) {
                    // Skip if teacher was already notified above (e.g., parent == teacher)
                    if (!notifiedUserIds.has(String(teacherId))) {
                        const code3 = 'TB' + Date.now().toString().slice(-8);
                        let msg3 = `Có bình luận mới cho bài tập: ${fullAssignment.TenBaiTap || ''}`;
                        let loaiNotif = 'answer';
                        let relatedEntity = withUser.MaGiaiDap;
                        if (parentId) {
                            msg3 = `Có phản hồi cho một bình luận trong bài tập: ${fullAssignment.TenBaiTap || ''}`;
                            loaiNotif = 'reply';
                            relatedEntity = parentId || withUser.MaGiaiDap;
                        }
                        const path = `/assignments/${mabaitap}`;
                        console.log('[notify] create teacher notification for answer:', { teacherId, path, loai: loaiNotif, relatedEntity });
                        const createdNotif = await createNotifIfNotExistsAnswer(teacherId, { MaThongBao: code3, manguoidung: teacherId, loai: loaiNotif, noidung: msg3, maentitylienquan: relatedEntity, loaientity: 'answer', duongdan: path });
                        if (createdNotif) notifiedUserIds.add(String(teacherId));
                    } else {
                        console.log('[notify] skipping teacher notification because user already notified (answer):', teacherId);
                    }
                }
            } catch (e) { console.error('Failed to notify assignment teacher:', e); }
        } catch (e) { console.error('Failed to create notifications for answer:', e); }

        res.status(201).json(withUser);
    } catch (err) {
        console.error('Lỗi khi tạo giải đáp:', err);
        res.status(500).json({ message: 'Lỗi server khi tạo giải đáp.' });
    }
};

exports.updateAnswer = async (req, res) => {
    try {
        const { id } = req.params;
        const { content } = req.body;
        const userId = req.user?.id || null;
        if (!userId) return res.status(401).json({ message: 'Unauthorized' });
        if (!content || !content.trim()) return res.status(400).json({ message: 'Nội dung không được rỗng.' });

        const answer = await GiaiDapBaiTap.findByPk(id);
        if (!answer) return res.status(404).json({ message: 'Không tìm thấy giải đáp.' });

        const role = req.user?.role;
        if (answer.manguoidung !== userId && role !== 2) return res.status(403).json({ message: 'Không có quyền sửa.' });

        answer.NoiDung = content.trim();
        await answer.save();

        const withUser = await GiaiDapBaiTap.findByPk(answer.MaGiaiDap, { include: [{ model: User, as: 'NguoiDung', attributes: ['manguoidung', 'hoten', 'avatar'] }] });
        res.json(withUser);
    } catch (err) {
        console.error('Lỗi khi cập nhật giải đáp:', err);
        res.status(500).json({ message: 'Lỗi server khi cập nhật giải đáp.' });
    }
};

exports.deleteAnswer = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user?.id || null;
        if (!userId) return res.status(401).json({ message: 'Unauthorized' });

        const answer = await GiaiDapBaiTap.findByPk(id);
        if (!answer) return res.status(404).json({ message: 'Không tìm thấy giải đáp.' });

        const role = req.user?.role;
        if (answer.manguoidung !== userId && role !== 2) return res.status(403).json({ message: 'Không có quyền xóa.' });

        await answer.destroy();
        res.json({ message: 'Đã xóa giải đáp.' });
    } catch (err) {
        console.error('Lỗi khi xóa giải đáp:', err);
        res.status(500).json({ message: 'Lỗi server khi xóa giải đáp.' });
    }
};

// Helper to generate a short code for MaGiaiDap
async function generateAnswerCode() {
    const last = await GiaiDapBaiTap.findOne({ order: [['MaGiaiDap', 'DESC']], attributes: ['MaGiaiDap'] });
    if (!last || !last.MaGiaiDap) return 'GD001';
    const num = parseInt(last.MaGiaiDap.replace(/\D+/g, '')) || 0;
    return `GD${String(num + 1).padStart(3, '0')}`;
}

exports.getAnswersByAssignment = async (req, res) => {
    try {
        const { mabaitap } = req.params;
        const answers = await GiaiDapBaiTap.findAll({
            where: { MaBaiTap: mabaitap },
            order: [['NgayTao', 'DESC']],
            include: [{ model: User, as: 'NguoiDung', attributes: ['manguoidung', 'hoten', 'avatar'] }]
        });
        res.json(answers);
    } catch (err) {
        console.error('Lỗi khi lấy giải đáp:', err);
        res.status(500).json({ message: 'Lỗi server khi lấy giải đáp.' });
    }
};

exports.postAnswer = async (req, res) => {
    try {
        const { mabaitap } = req.params;
        const { content, parentId } = req.body;
        const userId = req.user?.id || null;
        if (!userId) return res.status(401).json({ message: 'Unauthorized' });
        if (!content || !content.trim()) return res.status(400).json({ message: 'Nội dung không được rỗng.' });

        const code = await generateAnswerCode();
        const created = await GiaiDapBaiTap.create({
            MaGiaiDap: code,
            MaBaiTap: mabaitap,
            MaGiaiDapGoc: parentId || null,
            manguoidung: userId,
            NoiDung: content.trim(),
            NgayTao: new Date()
        });

        const withUser = await GiaiDapBaiTap.findByPk(created.MaGiaiDap, { include: [{ model: User, as: 'NguoiDung', attributes: ['manguoidung', 'hoten', 'avatar'] }] });
        // Notify parent answer owner (if replying) and the assignment teacher
        try {
            if (parentId) {
                try {
                    const parent = await GiaiDapBaiTap.findByPk(parentId);
                    if (parent && parent.manguoidung && parent.manguoidung !== userId) {
                        const code2 = 'TB' + Date.now().toString().slice(-8);
                        const msg2 = `Có phản hồi cho bình luận của bạn.`;
                        console.log('[notify] create reply notif for answer owner:', parent.manguoidung);
                        // Reply should navigate to assignment detail (public) so user sees the context
                        const replyPath = `/assignments/${mabaitap}`;
                        const n2 = await createNotifIfNotExistsAnswer(parent.manguoidung, { MaThongBao: code2, manguoidung: parent.manguoidung, loai: 'reply', noidung: msg2, maentitylienquan: parent.MaGiaiDap, loaientity: 'answer', duongdan: replyPath });
                        console.log('[notify] created reply notif id:', n2 && (n2.MaThongBao || n2.mathongbao));
                    }
                } catch (e) { console.error('Failed to notify parent answer owner:', e); }
            }

            // Notify teacher/author of course that a new answer/comment was posted for assignment
            try {
                const fullAssignment = await Assignment.findByPk(mabaitap, { include: [{ model: LessonModel, as: 'BaiHoc', include: [{ model: KhoaHoc, as: 'KhoaHoc', include: [{ model: User, as: 'NguoiTao', attributes: ['manguoidung'] }] }] }] });
                let teacherId = null;
                if (fullAssignment && fullAssignment.BaiHoc && fullAssignment.BaiHoc.KhoaHoc && fullAssignment.BaiHoc.KhoaHoc.NguoiTao) {
                    teacherId = fullAssignment.BaiHoc.KhoaHoc.NguoiTao.manguoidung;
                }
                if (teacherId && teacherId !== userId) {
                    const code3 = 'TB' + Date.now().toString().slice(-8);
                    // Default: new answer notification
                    let msg3 = `Có bình luận mới cho bài tập: ${fullAssignment.TenBaiTap || ''}`;
                    let loaiNotif = 'answer';
                    let relatedEntity = withUser.MaGiaiDap;
                    // If this post is a reply to an existing answer, mark it as a 'reply' notification
                    if (parentId) {
                        msg3 = `Có phản hồi cho một bình luận trong bài tập: ${fullAssignment.TenBaiTap || ''}`;
                        loaiNotif = 'reply';
                        relatedEntity = parentId || withUser.MaGiaiDap;
                    }
                    // For teachers, link directly to the assignment detail page so they see the answers in context
                    const path = `/assignments/${mabaitap}`;
                    console.log('[notify] create teacher notification for answer:', { teacherId, path, loai: loaiNotif, relatedEntity });
                    await createNotifIfNotExistsAnswer(teacherId, { MaThongBao: code3, manguoidung: teacherId, loai: loaiNotif, noidung: msg3, maentitylienquan: relatedEntity, loaientity: 'answer', duongdan: path });
                }
            } catch (e) { console.error('Failed to notify assignment teacher:', e); }
        } catch (e) { console.error('Failed to create notifications for answer:', e); }

        res.status(201).json(withUser);
    } catch (err) {
        console.error('Lỗi khi tạo giải đáp:', err);
        res.status(500).json({ message: 'Lỗi server khi tạo giải đáp.' });
    }
};

exports.updateAnswer = async (req, res) => {
    try {
        const { id } = req.params;
        const { content } = req.body;
        const userId = req.user?.id || null;
        if (!userId) return res.status(401).json({ message: 'Unauthorized' });
        if (!content || !content.trim()) return res.status(400).json({ message: 'Nội dung không được rỗng.' });

        const answer = await GiaiDapBaiTap.findByPk(id);
        if (!answer) return res.status(404).json({ message: 'Không tìm thấy giải đáp.' });

        // Allow update if owner or teacher (role 2)
        const role = req.user?.role;
        if (answer.manguoidung !== userId && role !== 2) return res.status(403).json({ message: 'Không có quyền sửa.' });

        answer.NoiDung = content.trim();
        await answer.save();

        const withUser = await GiaiDapBaiTap.findByPk(answer.MaGiaiDap, { include: [{ model: User, as: 'NguoiDung', attributes: ['manguoidung', 'hoten', 'avatar'] }] });
        res.json(withUser);
    } catch (err) {
        console.error('Lỗi khi cập nhật giải đáp:', err);
        res.status(500).json({ message: 'Lỗi server khi cập nhật giải đáp.' });
    }
};

exports.deleteAnswer = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user?.id || null;
        if (!userId) return res.status(401).json({ message: 'Unauthorized' });

        const answer = await GiaiDapBaiTap.findByPk(id);
        if (!answer) return res.status(404).json({ message: 'Không tìm thấy giải đáp.' });

        const role = req.user?.role;
        if (answer.manguoidung !== userId && role !== 2) return res.status(403).json({ message: 'Không có quyền xóa.' });

        await answer.destroy();
        res.json({ message: 'Đã xóa giải đáp.' });
    } catch (err) {
        console.error('Lỗi khi xóa giải đáp:', err);
        res.status(500).json({ message: 'Lỗi server khi xóa giải đáp.' });
    }
};
