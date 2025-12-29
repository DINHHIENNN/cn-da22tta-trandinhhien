const User = require('../models/User');

// Lấy thông tin người dùng hiện tại
exports.getMe = async (req, res) => {
    try {
        const id = req.user.id;
        const user = await User.findOne({
            where: { manguoidung: id },
            // Return all relevant columns so frontend can show full profile even if some fields are null
            attributes: ['manguoidung', 'hoten', 'gioi', 'email', 'avatar', 'trangthai', 'sodienthoai', 'vaitro', 'ngaytao', 'ngaycapnhat']
        });
        if (!user) return res.status(404).json({ message: 'Không tìm thấy người dùng.' });
        res.json(user);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi server.' });
    }
};

// Cập nhật thông tin người dùng hiện tại
exports.updateMe = async (req, res) => {
    try {
        const id = req.user.id;
        const { hoten, email, sodienthoai, avatar, matkhau, gioi } = req.body;
        console.log('updateMe body:', { hoten, email, sodienthoai, avatar, matkhau, gioi });
        const user = await User.findOne({ where: { manguoidung: id } });
        if (!user) return res.status(404).json({ message: 'Không tìm thấy người dùng.' });

        // Chỉ cập nhật các trường cho phép
        if (hoten !== undefined) user.hoten = hoten;
        if (email !== undefined) user.email = email;
        if (sodienthoai !== undefined) user.sodienthoai = sodienthoai;
        if (avatar !== undefined) user.avatar = avatar;
        if (gioi !== undefined) {
            // Only accept binary gender values: '1'/'0', 1/0, true/false
            let mapped;
            if (typeof gioi === 'string') {
                if (gioi === '1' || gioi.toLowerCase() === 'true') mapped = true;
                else if (gioi === '0' || gioi.toLowerCase() === 'false') mapped = false;
            } else if (typeof gioi === 'number') {
                mapped = gioi === 1;
            } else if (typeof gioi === 'boolean') {
                mapped = gioi;
            }
            if (mapped === undefined) {
                return res.status(400).json({ message: 'Giới tính chỉ nhận giá trị Nam hoặc Nữ.' });
            }
            user.gioi = mapped;
        }
        if (matkhau) user.matkhau = matkhau; // sẽ được hash bởi hook beforeUpdate

        // Force update the updatedAt (ngaycapnhat) timestamp so frontend sees the change
        user.ngaycapnhat = new Date();

        await user.save();

        // Reload to get latest values
        await user.reload();

        res.json({
            message: 'Cập nhật hồ sơ thành công.',
            user: {
                id: user.manguoidung,
                hoten: user.hoten,
                email: user.email,
                avatar: user.avatar,
                role: user.vaitro,
                gioi: user.gioi,
                ngaycapnhat: user.ngaycapnhat
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi server.' });
    }
};

// Xóa tài khoản hiện tại
exports.deleteMe = async (req, res) => {
    try {
        const id = req.user.id;
        const user = await User.findOne({ where: { manguoidung: id } });
        if (!user) return res.status(404).json({ message: 'Không tìm thấy người dùng.' });
        await user.destroy();
        res.json({ message: 'Tài khoản đã được xóa.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi server.' });
    }
};

// Upload avatar file (multipart) and set user's avatar to served URL
exports.uploadAvatar = async (req, res) => {
    try {
        console.log('In uploadAvatar controller; req.file =', req.file);
        const id = req.user.id;
        const user = await User.findOne({ where: { manguoidung: id } });
        if (!user) return res.status(404).json({ message: 'Không tìm thấy người dùng.' });

        if (!req.file) return res.status(400).json({ message: 'Không có file avatar.' });

        // Build public URL path (absolute) so frontend can load directly from backend
        const relativePath = `/assets/avatars/${req.file.filename}`;
        const host = req.get('host');
        const protocol = req.protocol;
        const avatarPath = `${protocol}://${host}${relativePath}`;
        user.avatar = avatarPath;
        user.ngaycapnhat = new Date();
        await user.save();
        await user.reload();

        res.json({ message: 'Avatar được tải lên thành công.', avatar: avatarPath, user: { id: user.manguoidung, hoten: user.hoten, avatar: user.avatar } });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi server khi upload avatar.' });
    }
};
