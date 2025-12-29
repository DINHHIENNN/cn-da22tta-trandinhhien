const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Lesson = sequelize.define('Lesson', {
    // 1. Cột Primary Key - SỬ DỤNG PASCALCASE CHO ATTRIBUTE, MAP ĐẾN LOWERCASE COLUMN
    MaBaiHoc: { // <-- Tên thuộc tính trong Model (PascalCase)
        type: DataTypes.STRING(10),
        primaryKey: true,
        allowNull: false,
        field: 'mabaihoc' // <-- Tên cột thực tế trong DB (Lowercase)
    },

    // 2. Khóa ngoại trỏ về KhoaHoc
    MaKhoaHoc: { // <-- Tên thuộc tính trong Model
        type: DataTypes.STRING(10),
        allowNull: false,
        field: 'makhoahoc', // <-- Tên cột thực tế trong DB
        references: {
            model: 'khoahoc',
            key: 'makhoahoc'
        }
    },

    // 3. Các Cột Dữ Liệu
    ThuTu: { // <-- Tên thuộc tính trong Model
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
        field: 'thutu' // <-- Tên cột thực tế trong DB
    },
    TenBaiHoc: { // <-- Tên thuộc tính trong Model
        type: DataTypes.STRING(255),
        allowNull: false,
        field: 'tenbaihoc' // <-- Tên cột thực tế trong DB
    },
    MoTa: { // <-- Tên thuộc tính trong Model
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'mota' // <-- Tên cột thực tế trong DB
    },
    ThoiLuong: { // <-- Tên thuộc tính trong Model
        type: DataTypes.INTEGER,
        allowNull: true,
        field: 'thoiluong' // <-- Tên cột thực tế trong DB
    },
    DuongDanVideo: { // <-- Tên thuộc tính trong Model
        type: DataTypes.STRING(255),
        allowNull: true,
        field: 'duongdanvideo' // <-- Tên cột thực tế trong DB
    },

    // 4. Cột Timestamps
    NgayTao: { // <-- Tên thuộc tính trong Model
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: 'ngaytao' // <-- Tên cột thực tế trong DB
    }
}, {
    tableName: 'baihoc',
    freezeTableName: true,

    // CẤU HÌNH QUAN TRỌNG: THÊM RÀNG BUỘC DUY NHẤT TỔNG HỢP (UNIQUE INDEX)
    indexes: [
        {
            unique: true,
            // Sử dụng tên cột thực tế trong DB (lowercase) cho index
            fields: ['makhoahoc', 'thutu']
        }
    ],

    // Cấu hình Timestamps
    timestamps: true,
    createdAt: 'NgayTao', // Sequelize sẽ tìm thuộc tính này và sử dụng field: 'ngaytao'
    updatedAt: false // Không sử dụng cột updated_at
});

module.exports = Lesson;