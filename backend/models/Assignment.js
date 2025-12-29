const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Assignment = sequelize.define('Assignment', {
    MaBaiTap: {
        type: DataTypes.STRING(10),
        primaryKey: true,
        allowNull: false,
        field: 'mabaitap'
    },
    MaBaiHoc: {
        type: DataTypes.STRING(10),
        allowNull: false,
        field: 'mabaihoc',
        references: {
            model: 'baihoc',
            key: 'mabaihoc'
        }
    },
    TenBaiTap: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: 'tenbaitap'
    },
    LoaiBaiTap: {
        type: DataTypes.STRING(50),
        allowNull: false,
        field: 'loaibaitap',
        defaultValue: 'essay', // essay, multiple-choice, mixed
        comment: 'Loại: essay (tự luận), multiple-choice (trắc nghiệm), mixed'
    },
    YeuCau: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'yeucau'
    },
    BaiViet: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'baiviet',
        comment: 'Đề bài dạng văn bản cho bài tự luận'
    },
    ChonDapAn: {
        type: DataTypes.JSON,
        allowNull: true,
        field: 'chondapan',
        comment: 'Câu hỏi trắc nghiệm dạng JSON: [{question, options, correctAnswer}]'
    },
    DuongDan: {
        type: DataTypes.STRING(255),
        allowNull: true,
        field: 'duongdan',
        comment: 'Đường dẫn file đính kèm (tài liệu, hình ảnh)'
    },
    ThoiGianLam: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: 'thoigianlam',
        comment: 'Thời gian làm bài (phút)'
    },
    DiemToiDa: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 10,
        field: 'diemtoida'
    },
    Thutu: {
        type: DataTypes.INTEGER,
        allowNull: true,
        field: 'thutu',
        comment: 'Thứ tự hiển thị của bài tập trong bài học'
    },
    NgayTao: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: 'ngaytao'
    }
}, {
    tableName: 'baitap',
    freezeTableName: true,
    timestamps: true,
    createdAt: 'NgayTao',
    updatedAt: false
});

module.exports = Assignment;
