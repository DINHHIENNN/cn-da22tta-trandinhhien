const { ThongBao } = require('../models');
const { Op } = require('sequelize');

// POST /api/notifications  (body: { manguoidung, loai, noidung, maentitylienquan, loaientity, duongdan })
const createNotification = async (req, res) => {
    try {
        const { manguoidung, loai, noidung, maentitylienquan, loaientity, duongdan } = req.body;
        if (!manguoidung || !loai || !noidung) return res.status(400).json({ message: 'Thiếu thông tin.' });
        // generate simple code
        const code = 'TB' + Date.now().toString().slice(-8);
        const n = await ThongBao.create({ MaThongBao: code, manguoidung, loai, noidung, maentitylienquan, loaientity, duongdan, daxem: false });
        return res.status(201).json({ message: 'Tạo thông báo thành công.', notification: n });
    } catch (err) {
        console.error('createNotification error', err);
        return res.status(500).json({ message: 'Lỗi server' });
    }
};

// GET /api/notifications/user/:manguoidung
const getNotificationsForUser = async (req, res) => {
    try {
        const { manguoidung } = req.params;
        const items = await ThongBao.findAll({ where: { manguoidung }, order: [['ngaytao', 'DESC']], limit: 50 });
        return res.json(items);
    } catch (err) {
        console.error('getNotificationsForUser error', err);
        return res.status(500).json({ message: 'Lỗi server' });
    }
};

// PUT /api/notifications/:mathongbao/read  mark as read
const markAsRead = async (req, res) => {
    try {
        const { mathongbao } = req.params;
        const n = await ThongBao.findByPk(mathongbao);
        if (!n) return res.status(404).json({ message: 'Không tìm thấy thông báo.' });
        n.daxem = true;
        await n.save();
        return res.json({ message: 'Đã đánh dấu đã xem.', notification: n });
    } catch (err) {
        console.error('markAsRead error', err);
        return res.status(500).json({ message: 'Lỗi server' });
    }
};

// DELETE /api/notifications/:mathongbao
const deleteNotification = async (req, res) => {
    try {
        const { mathongbao } = req.params;
        const n = await ThongBao.findByPk(mathongbao);
        if (!n) return res.status(404).json({ message: 'Không tìm thấy thông báo.' });
        await n.destroy();
        return res.json({ message: 'Đã xoá thông báo.' });
    } catch (err) {
        console.error('deleteNotification error', err);
        return res.status(500).json({ message: 'Lỗi server' });
    }
};

module.exports = { createNotification, getNotificationsForUser, markAsRead, deleteNotification };
