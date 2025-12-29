const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const crypto = require('crypto');

const EmailVerification = sequelize.define('EmailVerification', {
    MaXacMinh: {
        type: DataTypes.STRING(20),
        primaryKey: true,
        allowNull: false,
        field: 'maxacminh'
    },
    manguoidung: {
        type: DataTypes.STRING(100),
        allowNull: false,
        references: {
            model: 'nguoidung',
            key: 'manguoidung'
        }
    },
    MaToken: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: 'matoken'
    },
    DaXacMinh: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        field: 'daxacminh'
    },
    NgayTao: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: 'ngaytao'
    },
    NgayHetHan: {
        type: DataTypes.DATE,
        allowNull: false,
        field: 'ngayhethan',
        defaultValue: () => {
            const date = new Date();
            date.setHours(date.getHours() + 24); // Token hết hạn sau 24 giờ
            return date;
        }
    }
}, {
    tableName: 'xacminhemail',
    freezeTableName: true,
    timestamps: false
});

// Method tạo token ngẫu nhiên
EmailVerification.generateToken = () => {
    return crypto.randomBytes(32).toString('hex');
};

module.exports = EmailVerification;
