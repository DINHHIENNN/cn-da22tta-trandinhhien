import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { fetchCourseDetail } from '../../services/courseService';
import { enrollCourse, getEnrollmentDetail } from '../../services/enrollmentService';
import '../../styles/CourseDetail.css';
import { FaBookOpen, FaCalendarAlt, FaUserAlt, FaClock } from 'react-icons/fa';

const CourseDetail = () => {
    const { makhoahoc } = useParams();
    const navigate = useNavigate();
    const { isAuthenticated, user } = useAuth();
    const isPrivileged = (() => {
        const r = user?.role;
        if (r == null) return false;
        if (typeof r === 'number') return r === 2 || r === 3;
        if (typeof r === 'string') {
            const lower = r.toLowerCase();
            return lower.includes('teacher') || lower.includes('admin') || ['2', '3'].includes(r);
        }
        return false;
    })();

    const [course, setCourse] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [enrolling, setEnrolling] = useState(false);
    const [enrolled, setEnrolled] = useState(false);
    const [keyInput, setKeyInput] = useState('');
    const [showKeyModal, setShowKeyModal] = useState(false);

    useEffect(() => {
        const getCourseDetail = async () => {
            setLoading(true);
            try {
                const data = await fetchCourseDetail(makhoahoc);
                console.log('Course Detail Data:', data);
                setCourse(data);
            } catch (err) {
                console.error('Error fetching course detail:', err);
                setError('Không thể tải chi tiết khóa học này.');
            } finally {
                setLoading(false);
            }
        };

        if (makhoahoc) {
            getCourseDetail();
        }
    }, [makhoahoc]);

    useEffect(() => {
        const checkEnrollment = async () => {
            if (!isAuthenticated || !user) return setEnrolled(false);
            try {
                const info = await getEnrollmentDetail(user.id, makhoahoc);
                if (info) setEnrolled(true);
            } catch (err) {
                // 404 or other means not enrolled
                setEnrolled(false);
            }
        };
        checkEnrollment();
    }, [isAuthenticated, user, makhoahoc]);

    // Xử lý đăng ký khóa học
    const handleEnroll = async (key = null) => {
        if (!isAuthenticated || !user) {
            toast.error('❌ Vui lòng đăng nhập để đăng ký khóa học');
            setTimeout(() => navigate('/login'), 1500);
            return;
        }

        // Kiểm tra mật khẩu/key nếu khóa học yêu cầu
        const courseKey = course.matkhau || course.MatKhau;
        if (courseKey && key !== courseKey) {
            toast.error('❌ Key không chính xác');
            return;
        }

        try {
            setEnrolling(true);
            await enrollCourse({
                manguoidung: user.id,
                makhoahoc: makhoahoc
            });
            toast.success('✅ Đăng ký khóa học thành công!');
            setShowKeyModal(false);
            setKeyInput('');
        } catch (err) {
            if (err.response?.status === 409) {
                toast.error('⚠️ Bạn đã đăng ký khóa học này rồi');
            } else {
                toast.error('❌ Có lỗi xảy ra: ' + err.message);
            }
        } finally {
            setEnrolling(false);
        }
    };

    const handleEnrollClick = () => {
        if (!isAuthenticated) {
            toast.error('❌ Vui lòng đăng nhập trước');
            setTimeout(() => navigate('/login'), 1500);
            return;
        }

        const courseKey = course.matkhau || course.MatKhau;
        if (courseKey) {
            setShowKeyModal(true);
        } else {
            handleEnroll();
        }
    };

    if (loading) return <div className="detail-container">Đang tải chi tiết khóa học...</div>;
    if (error) return <div className="detail-container error">{error}</div>;
    if (!course) return <div className="detail-container error">Không tìm thấy khóa học.</div>;

    // Backend returns lessons under alias BaiHocs; keep fallbacks for older shapes
    const lessons = course.BaiHocs || course.lesson || course.lessons || [];
    const courseName = course.tenkhoahoc || course.TenKhoaHoc || '';
    const courseId = course.makhoahoc || course.MaKhoaHoc || '';
    const courseDesc = course.mota || course.MoTa || '';
    const courseCreatedAt = course.ngaytao || course.NgayTao;
    const courseKey = course.matkhau || course.MatKhau;
    const creator = course.NguoiTao || course.nguoitao || {};

    return (
        <div className="detail-container">
            {showKeyModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h3>Nhập Key để vào học</h3>
                        <input
                            type="password"
                            value={keyInput}
                            onChange={(e) => setKeyInput(e.target.value)}
                            placeholder="Nhập key"
                            onKeyPress={(e) => e.key === 'Enter' && handleEnroll(keyInput)}
                            autoFocus
                        />
                        <div className="modal-actions">
                            <button onClick={() => handleEnroll(keyInput)} disabled={enrolling}>
                                {enrolling ? 'Đang xử lý...' : 'Xác nhận'}
                            </button>
                            <button onClick={() => setShowKeyModal(false)} className="btn-cancel">
                                Hủy
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="course-header">
                <h1>{courseName}</h1>
                <p className="course-code">Mã khóa học: {courseId}</p>

                <div className="course-stats">
                    <span>
                        <FaUserAlt /> Giáo viên: {creator.hoten || course.manguoidung || creator.manguoidung}
                    </span>
                    <span>
                        <FaBookOpen /> Tổng số bài: {lessons.length}
                    </span>
                    <span>
                        <FaCalendarAlt /> Ngày tạo: {courseCreatedAt ? new Date(courseCreatedAt).toLocaleDateString() : 'Không rõ'}
                    </span>
                </div>

                {!isPrivileged ? (
                    enrolled ? (
                        <button className="btn-enroll" disabled style={{ background: '#999', cursor: 'default' }}>Đã tham gia</button>
                    ) : (
                        <button className="btn-enroll" onClick={handleEnrollClick} disabled={enrolling}>
                            {enrolling ? 'Đang xử lý...' : (courseKey ? 'Vào học (Yêu cầu Key)' : 'Vào học ngay')}
                        </button>
                    )
                ) : (
                    // For teachers/admins show disabled enroll button styled gray with white text
                    <button className="btn-enroll" disabled style={{ background: '#999', color: '#fff', cursor: 'default', marginTop: 8 }}>{courseKey ? 'Vào học (Yêu cầu Key)' : 'Vào học'}</button>
                )}
            </div>

            <div className="course-body">
                <h2>Giới thiệu về Khóa học</h2>
                <div className="course-description">
                    <p>{courseDesc || "Khóa học chưa có mô tả chi tiết."}</p>
                </div>

                <div className="course-content-list">
                    <h2>Nội dung Khóa học ({lessons.length} bài học)</h2>

                    {lessons.length === 0 ? (
                        <p className="empty-lesson">Khóa học này hiện chưa có bài học nào.</p>
                    ) : (
                        <ul className="lesson-list">
                            {lessons.map((lesson) => {
                                const lessonId = lesson.mabaihoc || lesson.MaBaiHoc;
                                const order = lesson.thutu || lesson.ThuTu;
                                const title = lesson.tenbaihoc || lesson.TenBaiHoc;
                                const desc = lesson.mota || lesson.MoTa;
                                const duration = lesson.thoiluong || lesson.ThoiLuong;
                                return (
                                    <li key={lessonId} className="lesson-item">
                                        <div className="lesson-number">{order}</div>
                                        <div className="lesson-info">
                                            <h4>{title}</h4>
                                            <p>{desc}</p>
                                        </div>
                                        <div className="lesson-duration">
                                            <FaClock /> {duration || 15} phút
                                        </div>
                                        <Link
                                            to={`/courses/${makhoahoc}/lessons/${lessonId}`}
                                            className="btn-view-lesson"
                                        >
                                            Xem bài
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CourseDetail;