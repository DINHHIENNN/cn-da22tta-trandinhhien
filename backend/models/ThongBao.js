const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const ThongBao = sequelize.define('ThongBao', {
    MaThongBao: {
        type: DataTypes.STRING(10),
        primaryKey: true,
        allowNull: false,
        field: 'mathongbao'
    },
    manguoidung: {
        type: DataTypes.STRING(100),
        allowNull: false,
        field: 'manguoidung'
    },
    loai: {
        type: DataTypes.STRING(50),
        allowNull: false,
        field: 'loaithongbao'
    },
    noidung: {
        type: DataTypes.TEXT,
        allowNull: false,
        field: 'noidung'
    },
    maentitylienquan: {
        type: DataTypes.STRING(50),
        allowNull: true,
        field: 'maentitylienquan'
    },
    loaientity: {
        type: DataTypes.STRING(50),
        allowNull: true,
        field: 'loaientitylienquan'
    },
    duongdan: {
        type: DataTypes.STRING(255),
        allowNull: true,
        field: 'duongdan'
    },
    daxem: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        field: 'daxem'
    },
    ngaytao: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: 'ngaytao'
    }
}, {
    tableName: 'thongbao',
    freezeTableName: true,
    timestamps: false
});

module.exports = ThongBao;
