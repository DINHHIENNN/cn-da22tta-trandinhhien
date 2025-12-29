// Cài đặt: npm install bcryptjs (để hash mật khẩu)
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const bcrypt = require('bcryptjs');
const User = sequelize.define('User', { // Đổi tên Model thành 'User' để dễ dàng sử dụng trong code
    // 1. Cột Primary Key - Dùng VARCHAR(10) theo CSDL SQL
    manguoidung: {
        type: DataTypes.STRING(100),
        primaryKey: true,
        allowNull: false
        // Mã sẽ được tạo thủ công trong controller với format ND + số
    },

    // 2. Các Cột Dữ Liệu Khác (Khớp với CSDL SQL)
    hoten: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    gioi: {
        type: DataTypes.BOOLEAN,
        allowNull: true
    },
    email: {
        type: DataTypes.STRING(255),
        unique: true,
        allowNull: false
    },
    avatar: {
        type: DataTypes.STRING(255),
        allowNull: true
    },
    trangthai: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: 'Active'
    },
    matkhau: {
        type: DataTypes.STRING(255), // Độ dài đủ cho chuỗi hash bcrypt
        allowNull: false
    },
    sodienthoai: {
        type: DataTypes.STRING(20),
        allowNull: true
    },
    vaitro: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1 // 1: Student, 2: Teacher, 3: Admin
    },

    // 3. Timestamps (Đã FIX lỗi allowNull cho NgayCapNhat)
    ngaytao: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    },
    ngaycapnhat: {
        type: DataTypes.DATE,
        allowNull: true // Cho phép NULL để khớp với CSDL SQL và khắc phục lỗi trước đó
    }
}, {
    tableName: 'nguoidung', // Tên bảng trong DB
    freezeTableName: true,

    // Cấu hình Timestamps
    timestamps: true,
    createdAt: 'ngaytao',
    updatedAt: 'ngaycapnhat' // Map updatedAt sang cột NgayCapNhat
});

// Hook: Tự động hash mật khẩu trước khi tạo (CREATE)
User.beforeCreate(async (user) => {
    if (user.matkhau) {
        const salt = await bcrypt.genSalt(10);
        user.matkhau = await bcrypt.hash(user.matkhau, salt);
    }
});

// Hook: Hash lại mật khẩu nếu nó bị thay đổi (cho các thao tác cập nhật)
User.beforeUpdate(async (user) => {
    if (user.changed('matkhau') && user.matkhau) {
        const salt = await bcrypt.genSalt(10);
        user.matkhau = await bcrypt.hash(user.matkhau, salt);
    }
});

// Phương thức để so sánh mật khẩu (sử dụng trong controller đăng nhập)
User.prototype.comparePassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.matkhau);
};

module.exports = User;