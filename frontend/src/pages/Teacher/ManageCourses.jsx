// File: frontend/src/pages/Teacher/ManageCourses.jsx
import React, { useState, useEffect } from 'react';
import { getMyCourses, createMyCourse, updateMyCourse, deleteMyCourse } from '../../services/teacherService';
import { useAuth } from '../../context/AuthContext';
import { notifyExternal } from '../../context/AuthContext';
import '../../styles/ManageCourses.css';
import { FaEdit, FaTrash, FaPlus, FaListUl, FaExclamationTriangle, FaArrowLeft } from 'react-icons/fa';
import { Link, useNavigate } from 'react-router-dom';

const ManageCourses = () => {
    const { user } = useAuth();
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [successMessage, setSuccessMessage] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [editingCourse, setEditingCourse] = useState(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [courseToDelete, setCourseToDelete] = useState(null);
    const [formData, setFormData] = useState({
        tenkhoahoc: '',
        mota: '',
        matkhau: '',
        manguoidung: localStorage.getItem('userId') || ''
    });

    // Check if user is teacher or admin (0 = student, 2 = teacher, 3 = admin)
    const isTeacherOrAdmin = (() => {
        const r = user?.role;
        if (r == null) return false;
        if (typeof r === 'number') return r === 2 || r === 3;
        if (typeof r === 'string') {
            const lower = r.toLowerCase();
            return lower.includes('teacher') || lower.includes('admin') || ['2', '3'].includes(r);
        }
        return false;
    })();

    // Lấy danh sách khóa học của giáo viên
    useEffect(() => {
        loadCourses();
    }, []);

    const loadCourses = async () => {
        try {
            setLoading(true);
            const data = await getMyCourses();
            setCourses(data);
        } catch (err) {
            setError('Không thể tải danh sách khóa học');
        } finally {
            setLoading(false);
        }
    };

    // Xử lý thay đổi input
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // Xử lý submit form
    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            if (editingCourse) {
                // Cập nhật khóa học
                await updateMyCourse(editingCourse.makhoahoc, {
                    tenkhoahoc: formData.tenkhoahoc,
                    mota: formData.mota,
                    matkhau: formData.matkhau
                });
                notifyExternal({ title: 'Thành công', message: 'Cập nhật khóa học thành công!', type: 'success' });
            } else {
                // Tạo khóa học mới
                await createMyCourse({
                    tenkhoahoc: formData.tenkhoahoc,
                    mota: formData.mota,
                    matkhau: formData.matkhau
                });
                notifyExternal({ title: 'Thành công', message: 'Tạo khóa học thành công!', type: 'success' });
            }
            resetForm();
            loadCourses();
        } catch (err) {
            notifyExternal({ title: 'Lỗi', message: 'Có lỗi xảy ra: ' + err.message, type: 'error' });
        }
    };

    // Chỉnh sửa khóa học
    const handleEdit = (course) => {
        setEditingCourse(course);
        setFormData({
            tenkhoahoc: course.tenkhoahoc,
            mota: course.mota,
            matkhau: course.matkhau || '',
            manguoidung: course.manguoidung
        });
        setShowForm(true);
    };

    // Xóa khóa học
    const handleDeleteClick = (course) => {
        setCourseToDelete(course);
        setShowDeleteModal(true);
    };

    const confirmDelete = async () => {
        if (!courseToDelete) return;

        try {
            await deleteMyCourse(courseToDelete.makhoahoc);
            setShowDeleteModal(false);
            setCourseToDelete(null);
            setSuccessMessage(`Đã xóa khóa học "${courseToDelete.tenkhoahoc}" thành công!`);
            setError(null);
            setTimeout(() => setSuccessMessage(null), 5000);
            loadCourses();
        } catch (err) {
            setShowDeleteModal(false);
            // Check if it's a permission error
            if (err.response?.status === 403) {
                setError('⛔ Bạn không có quyền xóa khóa học này. Chỉ có thể xóa khóa học do chính bạn tạo.');
            } else {
                setError('Có lỗi xảy ra khi xóa: ' + (err.response?.data?.message || err.message));
            }
            setTimeout(() => setError(null), 8000);
        }
    };

    const cancelDelete = () => {
        setShowDeleteModal(false);
        setCourseToDelete(null);
    };

    // Reset form
    const resetForm = () => {
        setFormData({
            tenkhoahoc: '',
            mota: '',
            matkhau: '',
            manguoidung: localStorage.getItem('userId') || ''
        });
        setEditingCourse(null);
        setShowForm(false);
    };

    const navigate = useNavigate();

    if (loading) return <div className="manage-container">Loading...</div>;

    return (
        <div className="manage-container">

            <div className="manage-header">
                <h1>Manage Courses</h1>
                <button className="btn-primary btn-add" onClick={() => setShowForm(!showForm)}>
                    <FaPlus /> Create New Course
                </button>
            </div>

            {error && <div className="error-message">{error}</div>}
            {successMessage && <div className="success-message">{successMessage}</div>}

            {!isTeacherOrAdmin && (
                <div className="warning-box">
                    <FaExclamationTriangle /> You do not have permission to access this page. Only teachers and administrators can manage courses.
                </div>
            )}

            {showForm && (
                <div className="form-container">
                    <h2>{editingCourse ? 'Edit Course' : 'Create New Course'}</h2>
                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label>Course Title *</label>
                            <input
                                type="text"
                                name="tenkhoahoc"
                                value={formData.tenkhoahoc}
                                onChange={handleInputChange}
                                required
                                placeholder="Enter course title"
                            />
                        </div>

                        <div className="form-group">
                            <label>Description</label>
                            <textarea
                                name="mota"
                                value={formData.mota}
                                onChange={handleInputChange}
                                placeholder="Enter course description"
                                rows="5"
                            />
                        </div>

                        <div className="form-group">
                            <label>Password (optional)</label>
                            <input
                                type="password"
                                name="matkhau"
                                value={formData.matkhau}
                                onChange={handleInputChange}
                                placeholder="Enter a password to protect the course (optional)"
                            />
                        </div>

                        <div className="form-actions">
                            <button type="submit" className="btn-primary">
                                {editingCourse ? 'Update' : 'Create'}
                            </button>
                            <button type="button" className="btn-secondary" onClick={resetForm}>
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {showDeleteModal && (
                <div className="modal-overlay">
                    <div className="modal-contentt">
                        <h2>Confirm Course Deletion</h2>
                        <p>
                            Are you sure you want to delete the course <strong>"{courseToDelete?.tenkhoahoc}"</strong>?
                        </p>
                        <p className="warning-text">
                            ⚠️ This will delete all lessons, assignments and related data. This action cannot be undone!
                        </p>
                        <div className="modal-actions">
                            <button className="btn-danger" onClick={confirmDelete}>
                                <FaTrash /> Delete Course
                            </button>
                            <button className="btn-secondary" onClick={cancelDelete}>
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="courses-table">
                <table>
                    <thead>
                        <tr>
                            <th>Course ID</th>
                            <th>Title</th>
                            <th>Description</th>
                            <th>Created At</th>
                            <th>Actions</th>
                            <th>Lessons</th>
                            <th>Students</th>
                        </tr>
                    </thead>
                    <tbody>
                        {courses.length === 0 ? (
                            <tr>
                                <td colSpan="7" className="text-center" style={{ textAlign: 'center' }}>No courses found</td>
                            </tr>
                        ) : (
                            courses.map(course => (
                                <tr key={course.makhoahoc}>
                                    <td>{course.makhoahoc}</td>
                                    <td>{course.tenkhoahoc}</td>
                                    <td>{course.mota?.substring(0, 50)}...</td>
                                    <td>{new Date(course.ngaytao).toLocaleDateString()}</td>
                                    <td className="actions">
                                        <button
                                            className="btn-edit" style={{ marginRight: -40 }}
                                            onClick={() => handleEdit(course)}
                                            disabled={!isTeacherOrAdmin}
                                            title="Chỉnh sửa"
                                        >
                                            <FaEdit />Update
                                        </button>
                                        <button
                                            className="btn-delete"
                                            onClick={() => handleDeleteClick(course)}
                                            disabled={!isTeacherOrAdmin}
                                            title="Xóa"
                                        >
                                            <FaTrash /> Delete
                                        </button>
                                    </td>
                                    <td>
                                        <Link className="btn-primary" to={`/teacher/courses/${course.makhoahoc}/lessons`}>
                                            <FaListUl /> Manage
                                        </Link>
                                    </td>
                                    <td>
                                        <Link className="btn-primary" to={`/teacher/courses/${course.makhoahoc}/students`}>
                                            <FaListUl /> View
                                        </Link>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default ManageCourses;
