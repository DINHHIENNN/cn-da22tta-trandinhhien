const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

// BinhLuan model: lưu bình luận theo bài học
const Comment = sequelize.define('Comment', {
    MaBinhLuan: {
        type: DataTypes.STRING(12),
        primaryKey: true,
        allowNull: false,
        field: 'mabinhluan'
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
    MaBinhLuanCha: {
        type: DataTypes.STRING(12),
        allowNull: true,
        field: 'mabinhluan_cha',
        references: {
            model: 'binhluan',
            key: 'mabinhluan'
        }
    },
    manguoidung: {
        type: DataTypes.STRING(100),
        allowNull: false,
        references: {
            model: 'nguoidung',
            key: 'manguoidung'
        }
    },
    NoiDung: {
        type: DataTypes.TEXT,
        allowNull: false,
        field: 'noidung'
    },
    NgayTao: {
        type: DataTypes.DATE,
        allowNull: true,
        defaultValue: DataTypes.NOW,
        field: 'ngaytao'
    }
}, {
    tableName: 'binhluan',
    freezeTableName: true,
    timestamps: true,
    createdAt: 'NgayTao',
    updatedAt: false
});

module.exports = Comment;
