// File: backend/models/index.js
// Mục đích: Tổng hợp tất cả các Models và định nghĩa mối quan hệ (Associations)

// 1. Import các Models con
// Các file này phải nằm cùng thư mục /models/ (Course.js, BaiHoc.js, User.js, Enrollment.js)
const CourseModel = require('./Course');
const LessonModel = require('./Lesson');
const UserModel = require('./User');
const EnrollmentModel = require('./Enrollment');
const CommentModel = require('./Comment');
const NotificationModel = require('./ThongBao');
// EmailVerificationModel removed
const AssignmentModel = require('./Assignment');
const SubmissionModel = require('./Submission');
const AnswerModel = require('./Answer');

// --- Định nghĩa Quan hệ (Associations) ---

// 1. Khóa Học và Bài Học (One-to-Many)
// Một Khóa Học có nhiều Bài Học
CourseModel.hasMany(LessonModel, {
    foreignKey: 'MaKhoaHoc', // Dùng tên thuộc tính trong Model Lesson
    as: 'BaiHocs' // Alias được Controller sử dụng để JOIN
});

// Một Bài Học thuộc về một Khóa Học
LessonModel.belongsTo(CourseModel, {
    foreignKey: 'MaKhoaHoc', // Dùng tên thuộc tính trong Model Lesson
    as: 'KhoaHoc'
});

// 1b. Bài Học và Bình Luận (One-to-Many)
LessonModel.hasMany(CommentModel, {
    foreignKey: 'MaBaiHoc',
    as: 'BinhLuans'
});

CommentModel.belongsTo(LessonModel, {
    foreignKey: 'MaBaiHoc',
    as: 'BaiHoc'
});

// 2. Khóa Học và Người Dùng (One-to-Many)
// Một Khóa Học được tạo bởi một Người Dùng
CourseModel.belongsTo(UserModel, {
    foreignKey: 'manguoidung', // Khóa ngoại trong bảng KhoaHoc (chữ thường)
    as: 'NguoiTao', // Alias được Controller sử dụng để JOIN

    // Đảm bảo ánh xạ đến khóa chính của User (giả định là manguoidung)
    targetKey: 'manguoidung'
});

// Một Người Dùng có thể tạo nhiều Khóa Học
UserModel.hasMany(CourseModel, {
    foreignKey: 'manguoidung', // Khóa ngoại trong bảng KhoaHoc
    as: 'KhoaHocsDaTao',
    sourceKey: 'manguoidung' // Chỉ định khóa nguồn trong UserModel
});

// 3. Enrollment (Đăng ký) - Many-to-Many giữa User và Course
// Một Người Dùng có thể đăng ký nhiều Khóa Học
UserModel.belongsToMany(CourseModel, {
    through: EnrollmentModel,
    foreignKey: 'manguoidung',
    otherKey: 'makhoahoc',
    as: 'KhoaHocDangKy'
});

// Một Khóa Học có thể được đăng ký bởi nhiều Người Dùng
CourseModel.belongsToMany(UserModel, {
    through: EnrollmentModel,
    foreignKey: 'makhoahoc',
    otherKey: 'manguoidung',
    as: 'NguoiDungDangKy'
});

// 4. Direct associations for Enrollment table (để dùng include trong Controller)
// Enrollment belongsTo KhoaHoc
EnrollmentModel.belongsTo(CourseModel, {
    foreignKey: 'makhoahoc',
    as: 'KhoaHoc'
});

// Enrollment belongsTo User
EnrollmentModel.belongsTo(UserModel, {
    foreignKey: 'manguoidung',
    as: 'NguoiDung'
});

// 5. Bình luận thuộc về Người dùng
CommentModel.belongsTo(UserModel, {
    foreignKey: 'manguoidung',
    as: 'NguoiDung'
});

// Notifications belong to user
NotificationModel.belongsTo(UserModel, {
    foreignKey: 'manguoidung',
    as: 'NguoiDung'
});

UserModel.hasMany(NotificationModel, {
    foreignKey: 'manguoidung',
    as: 'ThongBaos'
});

// Bình luận có thể trả lời bình luận khác (self-referential)
CommentModel.hasMany(CommentModel, {
    foreignKey: 'MaBinhLuanCha',
    as: 'Replies'
});

CommentModel.belongsTo(CommentModel, {
    foreignKey: 'MaBinhLuanCha',
    as: 'Parent'
});

// Answers (GiaiDapBaiTap) associations
AnswerModel.belongsTo(UserModel, {
    foreignKey: 'manguoidung',
    as: 'NguoiDung'
});

AnswerModel.belongsTo(AssignmentModel, {
    foreignKey: 'MaBaiTap',
    as: 'BaiTap'
});

AnswerModel.hasMany(AnswerModel, {
    foreignKey: 'MaGiaiDapGoc',
    as: 'Replies'
});

AnswerModel.belongsTo(AnswerModel, {
    foreignKey: 'MaGiaiDapGoc',
    as: 'Parent'
});

// Email verification model and associations removed

// 7. Assignment thuộc về Bài Học
LessonModel.hasMany(AssignmentModel, {
    foreignKey: 'MaBaiHoc',
    as: 'BaiTaps'
});

AssignmentModel.belongsTo(LessonModel, {
    foreignKey: 'MaBaiHoc',
    as: 'BaiHoc'
});

// 8. Submission - Nộp bài
AssignmentModel.hasMany(SubmissionModel, {
    foreignKey: 'MaBaiTap',
    as: 'NopBais'
});

SubmissionModel.belongsTo(AssignmentModel, {
    foreignKey: 'MaBaiTap',
    as: 'BaiTap'
});

UserModel.hasMany(SubmissionModel, {
    foreignKey: 'manguoidung',
    as: 'NopBaiTaps'
});

SubmissionModel.belongsTo(UserModel, {
    foreignKey: 'manguoidung',
    as: 'NguoiNop'
});

// --- Xuất các Models đã thiết lập quan hệ ---
// Tên xuất (KhoaHoc, BaiHoc, User, Enrollment) phải khớp với lệnh Destructuring trong Controller
module.exports = {
    KhoaHoc: CourseModel,
    Lesson: LessonModel,
    BaiHoc: LessonModel, // Alias cho tương thích với controller cũ
    User: UserModel,
    Enrollment: EnrollmentModel,
    BinhLuan: CommentModel,
    // XacMinhEmail removed
    BaiTap: AssignmentModel,
    NopBaiTap: SubmissionModel
    ,
    GiaiDapBaiTap: AnswerModel
    ,
    ThongBao: NotificationModel
};