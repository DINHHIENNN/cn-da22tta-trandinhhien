import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
    getCourseLessons,
    createCourseLesson,
    updateLesson as updateLessonApi,
    deleteLesson as deleteLessonApi
} from '../../services/teacherService';
import axios from '../../services/axios';
import { fetchCourseDetail } from '../../services/courseService';
import { useAuth } from '../../context/AuthContext';
import { notifyExternal } from '../../context/AuthContext';
import '../../styles/ManageLessons.css';
import { FaEdit, FaTrash, FaPlus, FaBars, FaExclamationTriangle, FaArrowLeft } from 'react-icons/fa';

const ManageLessons = () => {
    const { makhoahoc } = useParams();
    const { user } = useAuth();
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

    const [lessons, setLessons] = useState([]);
    const [course, setCourse] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [successMessage, setSuccessMessage] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [editingLesson, setEditingLesson] = useState(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [lessonToDelete, setLessonToDelete] = useState(null);

    const [formData, setFormData] = useState({
        tenbaihoc: '',
        mota: '',
        thoiluong: 15,
        duongdanvideo: ''
    });
    const [uploadingVideo, setUploadingVideo] = useState(false);

    const load = useCallback(async () => {
        try {
            setLoading(true);
            const [lessonData, courseData] = await Promise.all([
                getCourseLessons(makhoahoc),
                fetchCourseDetail(makhoahoc)
            ]);
            setLessons(lessonData || []);
            setCourse(courseData || null);
        } catch (err) {
            setError('Không thể tải dữ liệu');
        } finally {
            setLoading(false);
        }
    }, [makhoahoc]);

    useEffect(() => { load(); }, [load]);

    const resetForm = () => {
        setFormData({ tenbaihoc: '', mota: '', thoiluong: 15, duongdanvideo: '' });
        setEditingLesson(null);
        setShowForm(false);
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: name === 'thoiluong' ? parseInt(value) || 15 : value }));
    };

    const handleVideoFile = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            setUploadingVideo(true);
            const fd = new FormData();
            fd.append('file', file);
            // request folder=videos so server saves under /uploads/videos
            fd.append('folder', 'videos');
            const res = await axios.post('/uploads?folder=videos', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
            const path = res.data?.path;
            if (path) setFormData(prev => ({ ...prev, duongdanvideo: path }));
            notifyExternal({ title: 'Tải lên thành công', message: 'Video đã được tải lên.', type: 'success' });
        } catch (err) {
            console.error(err);
            notifyExternal({ title: 'Lỗi', message: 'Tải video thất bại', type: 'error' });
        } finally {
            setUploadingVideo(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingLesson) {
                await updateLessonApi(editingLesson.mabaihoc || editingLesson.MaBaiHoc, {
                    TenBaiHoc: formData.tenbaihoc,
                    MoTa: formData.mota,
                    ThoiLuong: formData.thoiluong,
                    DuongDanVideo: formData.duongdanvideo
                });
                notifyExternal({ title: 'Thành công', message: 'Cập nhật bài học thành công!', type: 'success' });
            } else {
                await createCourseLesson(makhoahoc, {
                    TenBaiHoc: formData.tenbaihoc,
                    MoTa: formData.mota,
                    ThoiLuong: formData.thoiluong,
                    DuongDanVideo: formData.duongdanvideo
                });
                notifyExternal({ title: 'Thành công', message: 'Tạo bài học thành công!', type: 'success' });
            }
            resetForm();
            load();
        } catch (err) {
            notifyExternal({ title: 'Lỗi', message: 'Có lỗi xảy ra: ' + (err.response?.data?.message || err.message), type: 'error' });
        }
    };

    const handleEdit = (lesson) => {
        setEditingLesson(lesson);
        setFormData({ tenbaihoc: lesson.tenbaihoc || lesson.TenBaiHoc, mota: lesson.mota || lesson.MoTa, thoiluong: lesson.thoiluong || lesson.ThoiLuong || 15, duongdanvideo: lesson.duongdanvideo || lesson.DuongDanVideo || '' });
        setShowForm(true);
    };

    const handleDeleteClick = (lesson) => {
        setLessonToDelete(lesson);
        setShowDeleteModal(true);
    };

    const confirmDelete = async () => {
        if (!lessonToDelete) return;
        try {
            await deleteLessonApi(lessonToDelete.mabaihoc || lessonToDelete.MaBaiHoc);
            setShowDeleteModal(false);
            setLessonToDelete(null);
            setSuccessMessage(`Đã xóa bài học "${lessonToDelete.tenbaihoc || lessonToDelete.TenBaiHoc}"`);
            setTimeout(() => setSuccessMessage(null), 4000);
            load();
        } catch (err) {
            notifyExternal({ title: 'Lỗi', message: 'Xóa thất bại: ' + (err.response?.data?.message || err.message), type: 'error' });
        }
    };

    const navigate = useNavigate();

    if (loading) return <div className="manage-container">Đang tải...</div>;

    return (
        <div className="manage-container">
            <button className="btn-back" onClick={() => { if (window.history.length > 1) navigate(-1); else navigate('/teacher/courses'); }}>
                <FaArrowLeft /> Quay lại
            </button>
            <div className="manage-header">
                <h1>Quản lý Bài học</h1>

                <div>
                    <button className="btn-primary btn-add" onClick={() => setShowForm(!showForm)}>
                        <FaPlus /> {editingLesson ? 'Chỉnh sửa bài học' : 'Tạo bài học mới'}
                    </button>
                </div>
            </div>

            {error && <div className="error-message">{error}</div>}
            {successMessage && <div className="success-message">{successMessage}</div>}

            {!isTeacherOrAdmin && (
                <div className="warning-box"><FaExclamationTriangle /> Bạn không có quyền truy cập trang này.</div>
            )}

            {showForm && (
                <div className="form-container">
                    <h2>{editingLesson ? 'Chỉnh sửa Bài học' : 'Tạo Bài học mới'}</h2>
                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label>Tên bài học *</label>
                            <input type="text" name="tenbaihoc" value={formData.tenbaihoc} onChange={handleInputChange} required />
                        </div>
                        <div className="form-group">
                            <label>Mô tả</label>
                            <textarea name="mota" value={formData.mota} onChange={handleInputChange} rows={4} />
                        </div>
                        <div className="form-row">
                            <div className="form-group">
                                <label>Thời lượng (phút)</label>
                                <input type="number" name="thoiluong" value={formData.thoiluong} onChange={handleInputChange} min={1} />
                            </div>
                            <div className="form-group">
                                <label>Video bài học (chọn file để tải lên)</label>
                                <div>
                                    <input type="file" accept="video/*" onChange={handleVideoFile} disabled={uploadingVideo} />
                                </div>
                                {uploadingVideo && <div style={{ marginTop: 8 }}>Đang tải video...</div>}
                                {formData.duongdanvideo && <div style={{ marginTop: 8 }}>Đường dẫn video: {formData.duongdanvideo}</div>}
                            </div>
                        </div>
                        <div className="form-actions">
                            <button type="submit" className="btn-primary">{editingLesson ? 'Cập nhật' : 'Tạo'}</button>
                            <button type="button" className="btn-secondary" onClick={resetForm}>Hủy</button>
                        </div>
                    </form>
                </div>
            )}

            <div className="courses-table">
                <table>
                    <thead>
                        <tr>
                            <th style={{ textAlign: "left" }}>Thứ tự</th>
                            <th>Tên bài học</th>
                            <th>Mô tả</th>
                            <th style={{ textAlign: "left" }}>Thời lượng</th>
                            {/* <th style={{ textAlign: "left" }}>Link video</th> */}
                            <th>Hành động</th>
                            <th>Bài tập</th>
                        </tr>
                    </thead>
                    <tbody>
                        {lessons.length === 0 ? (
                            <tr><td colSpan={7} className="text-center">Không có bài học nào</td></tr>
                        ) : (
                            lessons.map((lesson, idx) => (
                                <tr key={lesson.mabaihoc || lesson.MaBaiHoc}>
                                    <td>{lesson.thutu || idx + 1}</td>
                                    <td>{lesson.tenbaihoc || lesson.TenBaiHoc}</td>
                                    <td>{(lesson.mota || lesson.MoTa || '').substring(0, 60)}...</td>
                                    <td>{lesson.thoiluong || lesson.ThoiLuong} phút</td>
                                    {/* <td>{(lesson.duongdanvideo || lesson.DuongDanVideo) ? <a href={lesson.duongdanvideo || lesson.DuongDanVideo} target="_blank" rel="noreferrer">Xem</a> : 'Chưa có'}</td> */}
                                    <td className="actions">
                                        <button className="btn-edit" style={{ marginRight: -40 }} onClick={() => handleEdit(lesson)} disabled={!isTeacherOrAdmin}><FaEdit /> Sửa</button>
                                        <button className="btn-delete" onClick={() => handleDeleteClick(lesson)} disabled={!isTeacherOrAdmin} style={{ marginLeft: 8 }}><FaTrash /> Xóa</button>
                                    </td>
                                    <td>
                                        <Link className="btn-primary" to={`/teacher/courses/${makhoahoc}/lessons/${lesson.mabaihoc || lesson.MaBaiHoc}/assignments`}>
                                            <FaBars style={{ marginRight: 8 }} /> Quản lý
                                        </Link>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {showDeleteModal && lessonToDelete && (
                <div className="modal-overlay">
                    <div className="modal-contentt">
                        <h2>Xác nhận xóa bài học</h2>
                        <p>Bạn có chắc chắn muốn xóa bài học <strong>"{lessonToDelete.tenbaihoc || lessonToDelete.TenBaiHoc}"</strong>?</p>
                        <div className="modal-actions">
                            <button className="btn-danger" onClick={confirmDelete}><FaTrash /> Xóa</button>
                            <button className="btn-secondary" onClick={() => setShowDeleteModal(false)}>Hủy</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ManageLessons;
