const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Course = sequelize.define('Course', {
    // 1. Cột Primary Key
    makhoahoc: {
        type: DataTypes.STRING(10),
        primaryKey: true,
        allowNull: false
    },

    // 2. Các Cột Dữ Liệu
    manguoidung: {
        type: DataTypes.STRING(10),
        allowNull: false
    },
    tenkhoahoc: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    mota: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    tongsobai: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    matkhau: {
        type: DataTypes.STRING(255),
        allowNull: true
    },

    // 3. Cột Timestamps (Chỉ có ngaytao)
    ngaytao: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW
    }
}, {
    // Cấu hình Bắt buộc cho PostgreSQL
    tableName: 'khoahoc',
    freezeTableName: true,

    // Cấu hình Timestamps
    timestamps: true, // Kích hoạt chức năng timestamps
    createdAt: 'ngaytao', // Map 'createdAt' của Sequelize sang cột 'ngaytao'
    updatedAt: false // <<<<< QUAN TRỌNG: TẮT CỘT ngaycapnhat (updatedAt) >>>>>
});

module.exports = Course;