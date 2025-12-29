// File: backend/models/Enrollment.js
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

// Mapped to existing DB table. Postgres folds unquoted identifiers to lowercase,
// so use lowercase table and column names to match the actual DB objects.
const Enrollment = sequelize.define('Enrollment', {
    makhddk: {
        type: DataTypes.STRING(10),
        primaryKey: true,
        allowNull: false,
        field: 'MaKHDDK'
    },
    manguoidung: {
        type: DataTypes.STRING(100),
        allowNull: false,
        field: 'MaNguoiDung'
    },
    makhoahoc: {
        type: DataTypes.STRING(10),
        allowNull: false,
        field: 'MaKhoaHoc'
    },
    ngaydangky: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: 'NgayDangKy'
    },
    trangthai: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: 'Enrolled',
        field: 'TrangThai'
    }
}, {
    tableName: 'khoahocdadangky', // lowercase to match unquoted DB table
    freezeTableName: true,
    timestamps: false
});

module.exports = Enrollment;
