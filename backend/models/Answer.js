const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

// GiaiDapBaiTap model: lưu các giải đáp / thảo luận cho bài tập
const Answer = sequelize.define('Answer', {
    MaGiaiDap: {
        type: DataTypes.STRING(12),
        primaryKey: true,
        allowNull: false,
        field: 'magiaidap'
    },
    MaBaiTap: {
        type: DataTypes.STRING(10),
        allowNull: false,
        field: 'mabaitap',
        references: {
            model: 'baitap',
            key: 'mabaitap'
        }
    },
    MaGiaiDapGoc: {
        type: DataTypes.STRING(12),
        allowNull: true,
        field: 'magiaidapgoc'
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
    tableName: 'giaidapbaitap',
    freezeTableName: true,
    timestamps: true,
    createdAt: 'NgayTao',
    updatedAt: false
});

module.exports = Answer;
