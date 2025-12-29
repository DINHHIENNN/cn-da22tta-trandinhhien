import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { getEnrolledCourses, unenrollCourse } from '../../services/enrollmentService';
import { getMyCourses } from '../../services/teacherService';
import '../../styles/MyLearning.css';
import { FaBook, FaClock, FaTrash, FaPlay, FaEdit } from 'react-icons/fa';

const MyLearning = () => {
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
    const [enrollments, setEnrollments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const isTeacher = (() => {
        const r = user?.role;
        if (r == null) return false;
        if (typeof r === 'number') return r === 2 || r === 3;
        if (typeof r === 'string') {
            const lower = r.toLowerCase();
            return lower.includes('teacher') || lower.includes('giang') || lower.includes('admin') || ['2', '3'].includes(r);
        }
        return false;
    })();

    useEffect(() => {
        if (isAuthenticated && user) {
            loadEnrollments();
        } else {
            setLoading(false);
        }
    }, [isAuthenticated, user]);

    const loadEnrollments = async () => {
        if (!user?.id) {
            setError('User information not found');
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            if (isTeacher) {
                // Giáo viên: lấy các khóa học đã tạo
                const data = await getMyCourses();
                console.log('Teacher courses:', data);
                // Map to match enrollment structure for UI
                const mapped = data.map(course => ({
                    makhoahoc: course.makhoahoc,
                    KhoaHoc: {
                        tenkhoahoc: course.tenkhoahoc,
                        mota: course.mota,
                        ngaytao: course.ngaytao
                    },
                    trangthai: 'Giảng dạy',
                    tiendobaihoc: 100,
                    ngaydangky: course.ngaytao
                }));
                setEnrollments(mapped);
            } else {
                // Học viên: lấy các khóa học đã đăng ký
                const data = await getEnrolledCourses(user.id);
                console.log('Enrollment data:', data);
                setEnrollments(data);
            }
        } catch (err) {
            console.error('Error loading courses:', err);
            setError(`Failed to load course list: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    const handleViewCourse = (makhoahoc) => {
        navigate(`/courses/${makhoahoc}`);
    };

    const handleUnenroll = async (makhoahoc) => {
        if (window.confirm('Are you sure you want to unenroll from this course?')) {
            try {
                await unenrollCourse(user.id, makhoahoc);
                toast.success('✅ Unenrolled successfully!');
                loadEnrollments();
            } catch (err) {
                toast.error('❌ Error: ' + err.message);
            }
        }
    };

    if (loading) return <div className="mylearning-container">Loading...</div>;
    if (error) return <div className="mylearning-container error-message">{error}</div>;

    return (
        <div className="mylearning-container">
            <div className="mylearning-header">
                <h1>{isTeacher ? 'My Courses (Teaching)' : 'My Courses'}</h1>
                <p className="course-count">
                    <FaBook /> Total: {enrollments.length} courses
                </p>
            </div>

            {enrollments.length === 0 ? (
                <div className="empty-state">
                    <FaBook size={48} />
                    <h2>{isTeacher ? 'You have not created any courses' : 'You have not enrolled in any courses'}</h2>
                    <p>{isTeacher ? 'Create your first course!' : 'Explore available courses and start learning!'}</p>
                    <button
                        className="btn-explore"
                        onClick={() => navigate(isTeacher ? '/teacher/courses' : '/courses')}
                    >
                        {isTeacher ? 'Create Course' : 'Explore Courses'}
                    </button>
                </div>
            ) : (
                <div className="courses-grid">
                    {enrollments.map(enrollment => (
                        <div key={enrollment.makhoahoc} className="course-card">
                            <div className="course-header-card">
                                <h3>{enrollment.KhoaHoc?.tenkhoahoc || 'Khóa học'}</h3>
                                <span className={`status status-${enrollment.trangthai?.toLowerCase()}`}>
                                    {enrollment.trangthai}
                                </span>
                            </div>

                            <div className="course-body-card">
                                <p className="course-desc">
                                    {enrollment.KhoaHoc?.mota?.substring(0, 100)}...
                                </p>

                                {!isTeacher && (
                                    <>
                                        <div className="course-meta">
                                            <span className="meta-item">
                                                <FaClock /> Progress: {(enrollment.tiendobaihoc ?? 0)}%
                                            </span>
                                        </div>

                                        <div className="progress-bar">
                                            <div
                                                className="progress-fill"
                                                style={{ width: `${(enrollment.tiendobaihoc ?? 0)}%` }}
                                            ></div>
                                        </div>
                                    </>
                                )}

                                <p className="enroll-date">
                                    {isTeacher ? 'Created:' : 'Enrolled:'} {new Date(enrollment.ngaydangky).toLocaleDateString()}
                                </p>
                            </div>

                            <div className="course-footer-card">
                                {isTeacher ? (
                                    <>
                                        <button
                                            className="btn-continue"
                                            onClick={() => navigate(`/teacher/courses/${enrollment.makhoahoc}/lessons`)}
                                        >
                                            <FaEdit /> Manage Lessons
                                        </button>
                                            <button
                                                className="btn-continue"
                                                onClick={() => handleViewCourse(enrollment.makhoahoc)}
                                                title="View details"
                                            >
                                                <FaPlay />
                                            </button>
                                    </>
                                ) : (
                                    <>
                                        <button
                                            className="btn-continue"
                                            onClick={() => handleViewCourse(enrollment.makhoahoc)}
                                        >
                                            <FaPlay /> Continue Learning
                                        </button>
                                        <button
                                            className="btn-unenroll"
                                            onClick={() => handleUnenroll(enrollment.makhoahoc)}
                                            title="Unenroll"
                                        >
                                            <FaTrash />
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default MyLearning;
