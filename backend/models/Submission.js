const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Submission = sequelize.define('Submission', {
    MaNopBaiTap: {
        type: DataTypes.STRING(15),
        primaryKey: true,
        allowNull: false,
        field: 'manopbaitap'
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
    manguoidung: {
        type: DataTypes.STRING(100),
        allowNull: false,
        references: {
            model: 'nguoidung',
            key: 'manguoidung'
        }
    },
    DapAnBaiViet: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'dapanbaiviet',
        comment: 'Đáp án dạng tự luận'
    },
    DapAnTracNghiem: {
        type: DataTypes.JSON,
        allowNull: true,
        field: 'dapantracnghiem',
        comment: 'Đáp án trắc nghiệm dạng JSON: {questionId: selectedAnswer}'
    },
    DapAnFileAudio: {
        type: DataTypes.STRING(255),
        allowNull: true,
        field: 'dapanfileaudio',
        comment: 'Đường dẫn file audio/video nếu có'
    },

    ThoiGianNop: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: 'thoigiannop'
    },
    DiemSo: {
        type: DataTypes.FLOAT,
        allowNull: true,
        field: 'diemso',
        comment: 'Điểm sau khi chấm, null nếu chưa chấm'
    },
    NhanXet: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'nhanxet',
        comment: 'Nhận xét / phản hồi của giáo viên'
    },
    TrangThai: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: 'submitted',
        field: 'trangthai',
        comment: 'submitted, graded, returned'
    }
}, {
    tableName: 'nopbaitap',
    freezeTableName: true,
    timestamps: true,
    createdAt: 'ThoiGianNop',
    updatedAt: false
});

module.exports = Submission;
