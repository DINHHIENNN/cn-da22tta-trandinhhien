import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getCourseStudents } from '../../services/teacherService';
import { fetchCourseDetail } from '../../services/courseService';
import { FaUserGraduate, FaEnvelope, FaIdCard, FaCalendarAlt, FaChartLine, FaArrowLeft } from 'react-icons/fa';
import '../../styles/Students.css';

const Students = () => {
    const { makhoahoc } = useParams();
    const navigate = useNavigate();
    const [students, setStudents] = useState([]);
    const [course, setCourse] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const load = async () => {
            try {
                setLoading(true);
                const [studentsData, courseData] = await Promise.all([
                    getCourseStudents(makhoahoc),
                    fetchCourseDetail(makhoahoc)
                ]);
                setStudents(studentsData || []);
                setCourse(courseData || null);
            } catch (e) {
                setError('Không tải được danh sách học viên');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [makhoahoc]);

    if (loading) return <div className="students-container">Đang tải...</div>;
    if (error) return <div className="students-container error-message">{error}</div>;

    return (
        <div className="students-container">
            <button className="btn-back" onClick={() => { if (window.history.length > 1) navigate(-1); else navigate('/teacher/courses'); }}>
                <FaArrowLeft /> Quay lại
            </button>
            <div className="students-header">
                <div className="header-info">
                    <h1>Danh sách Học viên</h1>
                    <p className="course-title">Khóa học: {course?.tenkhoahoc || makhoahoc}</p>
                    <div className="stats-summary">
                        <div className="stat-item">
                            <FaUserGraduate />
                            <span>Tổng số: <strong>{students.length}</strong> học viên</span>
                        </div>
                    </div>
                </div>
            </div>

            {students.length === 0 ? (
                <div className="empty-state">
                    <FaUserGraduate size={48} />
                    <h2>Chưa có học viên nào đăng ký</h2>
                    <p>Học viên sẽ xuất hiện ở đây khi họ đăng ký khóa học của bạn.</p>
                </div>
            ) : (
                <div className="students-grid">
                    {students.map((enrollment, index) => {
                        const student = enrollment.NguoiDung || enrollment.user || enrollment;
                        return (
                            <div key={(student?.manguoidung || index) + makhoahoc} className="student-card">
                                <div className="student-number">#{index + 1}</div>
                                <div className="student-avatar">
                                    {student?.avatar ? (
                                        <img src={student.avatar} alt={student.hoten} />
                                    ) : (
                                        <FaUserGraduate size={32} />
                                    )}
                                </div>
                                <div className="student-info">
                                    <h3 className="student-name">{student?.hoten || 'Chưa có tên'}</h3>
                                    <div className="student-details">
                                        <div className="detail-item">
                                            <FaIdCard className="icon" />
                                            <span className="label">Mã HV:</span>
                                            <span
                                                className="value student-id"
                                                title={student?.manguoidung || 'N/A'}
                                            >
                                                {student?.manguoidung || 'N/A'}
                                            </span>
                                        </div>
                                        <div className="detail-item">
                                            <FaEnvelope className="icon" />
                                            <span className="label">Email:</span>
                                            <span className="value">{student?.email || 'N/A'}</span>
                                        </div>
                                        <div className="detail-item">
                                            <FaCalendarAlt className="icon" />
                                            <span className="label">Ngày đăng ký:</span>
                                            <span className="value">
                                                {enrollment.ngaydangky
                                                    ? new Date(enrollment.ngaydangky).toLocaleDateString('vi-VN')
                                                    : 'N/A'}
                                            </span>
                                        </div>
                                        <div className="detail-item">
                                            <FaChartLine className="icon" />
                                            <span className="label">Tiến độ:</span>
                                            <span className="value">{enrollment.tiendobaihoc || 0}%</span>
                                        </div>
                                    </div>
                                    <div className="student-status">
                                        <span className={`status-badge status-${(enrollment.trangthai || 'na').toString().toLowerCase()}`}>
                                            {enrollment.trangthai || 'N/A'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default Students;
