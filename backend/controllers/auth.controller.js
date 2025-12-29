// controllers/auth.controller.js
const User = require('../models/User'); // Đảm bảo đường dẫn này đúng
const jwt = require('jsonwebtoken');
const authConfig = require('../config/auth');
// const models = require('../models');

/**
 * @desc Xử lý logic Đăng nhập
 * @route POST /api/auth/login
 * @access Public
 */
exports.login = async (req, res) => {
    const { email, password } = req.body;
    // Kiểm tra input cơ bản
    if (!email || !password) {
        return res.status(400).json({ message: 'Vui lòng cung cấp đầy đủ Email và Mật khẩu.' });
    }

    try {
        // 1. Tìm người dùng bằng email
        const user = await User.findOne({
            where: { email: email },
            // Chọn các trường cần thiết (đảm bảo tên cột lowercase trong DB)
            attributes: ['manguoidung', 'email', 'matkhau', 'vaitro', 'hoten', 'avatar']
        });

        if (!user) {
            return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng.' });
        }

        // 2. So sánh mật khẩu (Model User cần có phương thức comparePassword)
        const isMatch = await user.comparePassword(password);

        if (!isMatch) {
            return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng.' });
        }

        // No email verification required — allow login

        // 3. Tạo JWT Token
        const payload = {
            id: user.manguoidung,
            role: user.vaitro
        };
        const token = jwt.sign(payload, authConfig.secret, {
            expiresIn: authConfig.tokenExpiresIn
        });

        // 4. Trả về kết quả thành công
        res.json({
            message: 'Đăng nhập thành công!', setTimeout: 2000,
            token: token,
            user: {
                id: user.manguoidung,
                email: user.email,
                role: user.vaitro,
                hoten: user.hoten,
                avatar: user.avatar
            }
        });

    } catch (error) {
        console.error('Lỗi server khi đăng nhập (Sequelize):', error);
        res.status(500).json({ message: 'Lỗi server nội bộ.' });
    }
};

/**
 * @desc Xử lý logic Đăng ký
 * @route POST /api/auth/register
 * @access Public
 */
exports.register = async (req, res) => {
    // 1. Lấy thông tin từ body request
    const { hoten, email, password } = req.body;

    if (!hoten || !email || !password) {
        return res.status(400).json({ message: 'Vui lòng cung cấp đầy đủ Họ tên, Email và Mật khẩu.' });
    }

    try {
        // 2. Kiểm tra người dùng đã tồn tại chưa
        const existingUser = await User.findOne({ where: { email: email } });

        if (existingUser) {
            return res.status(409).json({ message: 'Email đã tồn tại. Vui lòng sử dụng email khác.' });
        }

        // 3. Tạo mã người dùng tự động (ND001, ND002, ...)
        const lastUser = await User.findOne({
            order: [['manguoidung', 'DESC']],
            attributes: ['manguoidung'],
            where: {
                manguoidung: {
                    [require('sequelize').Op.like]: 'ND%'
                }
            }
        });

        let newUserCode = 'ND001';
        if (lastUser && lastUser.manguoidung) {
            const lastNumber = parseInt(lastUser.manguoidung.substring(2)) || 0;
            newUserCode = `ND${String(lastNumber + 1).padStart(3, '0')}`;
        }

        // 4. Tạo người dùng mới
        // Model User sẽ tự động hash 'password' thành 'matkhau' thông qua beforeCreate hook
        const newUser = await User.create({
            manguoidung: newUserCode,
            hoten: hoten,
            email: email,
            matkhau: password, // Sequelize sẽ hash nó
            vaitro: 1 // Mặc định là Học viên (1)
        });

        // 6. Trả về kết quả thành công và trả token để tự động đăng nhập
        const payload = {
            id: newUser.manguoidung,
            role: newUser.vaitro
        };
        const token = jwt.sign(payload, authConfig.secret, { expiresIn: authConfig.tokenExpiresIn });

        res.status(201).json({
            message: 'Đăng ký thành công và đã đăng nhập.',
            token,
            user: {
                id: newUser.manguoidung,
                email: newUser.email,
                hoten: newUser.hoten,
                role: newUser.vaitro,
                avatar: newUser.avatar
            }
        });

    } catch (error) {
        console.error('Lỗi server khi đăng ký:', error);
        res.status(500).json({ message: 'Lỗi server nội bộ.' });
    }
};

/**
 * @desc Xử lý xác minh email
 * @route GET /api/auth/verify
 * @access Public
 */
// Note: email verification flow removed — no verify handler