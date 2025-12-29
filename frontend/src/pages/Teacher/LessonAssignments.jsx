import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import '../../styles/LessonAssignments.css';
import { fetchAssignmentsByLesson, fetchLessonDetail } from '../../services/lessonService';
import { FaPlus, FaArrowLeft, FaEdit, FaTrash, FaListUl } from 'react-icons/fa';
import { createAssignment, updateAssignmentApi, deleteAssignmentApi, fetchAssignmentDetail } from '../../services/assignmentService';
import axios from '../../services/axios';
import { notifyExternal } from '../../context/AuthContext';
import { useAuth } from '../../context/AuthContext';

const LessonAssignments = () => {
    const { makhoahoc, mabaihoc } = useParams();
    const navigate = useNavigate();
    const [assignments, setAssignments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [lesson, setLesson] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({ tenbaitap: '', loaibaitap: 'writing', yeucau: '', baiviet: '', chondapan: null, duongdan: '', thoigianlam: 0, diemtoida: 10, thutu: null });
    const [questions, setQuestions] = useState([]); // array of { id, hoi, a,b,c,d, dapan_dung }
    const [uploading, setUploading] = useState(false);

    const load = async () => {
        try {
            setLoading(true);
            const [arr, lessonDetail] = await Promise.all([
                fetchAssignmentsByLesson(mabaihoc),
                fetchLessonDetail(mabaihoc)
            ]);
            setAssignments(Array.isArray(arr) ? arr : []);
            setLesson(lessonDetail || null);
        } catch (err) {
            console.error(err);
            notifyExternal({ title: 'Lỗi', message: 'Không lấy được danh sách bài tập.', type: 'error' });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { if (mabaihoc) load(); }, [mabaihoc]);

    const openCreate = () => {
        setEditing(null);
        setForm({ tenbaitap: '', loaibaitap: 'writing', yeucau: '', baiviet: '', chondapan: null, duongdan: '', thoigianlam: 0, diemtoida: 10, thutu: null });
        setQuestions([]);
        setShowForm(true);
    };

    const openEdit = async (a) => {
        try {
            // fetch full assignment detail to ensure ChonDapAn and other fields are present
            const mabaitap = a.MaBaiTap || a.mabaitap;
            const detail = await fetchAssignmentDetail(mabaitap);
            setEditing(detail);
            setForm({
                tenbaitap: detail.TenBaiTap || detail.tenbaitap,
                loaibaitap: detail.LoaiBaiTap || detail.loaibaitap || 'writing',
                yeucau: detail.YeuCau || detail.yeucau || '',
                baiviet: detail.BaiViet || detail.baiviet || '',
                chondapan: detail.ChonDapAn || detail.chondapan || null,
                duongdan: detail.DuongDan || detail.duongdan || '',
                thoigianlam: detail.ThoiGianLam || detail.thoigianlam || 0,
                diemtoida: detail.DiemToiDa || detail.diemtoida || 10,
                thutu: detail.Thutu || detail.thutu || null
            });

            // normalize and load questions
            try {
                const raw = detail.ChonDapAn || detail.chondapan || detail.chon_dap_an;
                let parsed = raw;
                if (typeof raw === 'string') parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    const arr = Object.entries(parsed).map(([k, v], idx) => ({
                        id: k || `cau${idx + 1}`,
                        hoi: v.hoi || v.question || v.q || '',
                        a: v.a || v.optionA || v.optA || '',
                        b: v.b || v.optionB || v.optB || '',
                        c: v.c || v.optionC || v.optC || '',
                        d: v.d || v.optionD || v.optD || '',
                        dapan_dung: v.dapan_dung || v.correctAnswer || v.answer || v.dapan || ''
                    }));
                    setQuestions(arr);
                } else setQuestions([]);
            } catch (e) { setQuestions([]); }

            setShowForm(true);
        } catch (err) {
            console.error('Lỗi tải chi tiết bài tập:', err);
            notifyExternal({ title: 'Lỗi', message: 'Không thể tải chi tiết bài tập để sửa.', type: 'error' });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editing) {
                const payload = {
                    tenbaitap: form.tenbaitap,
                    loaibaitap: form.loaibaitap,
                    yeucau: form.yeucau,
                    // Only send `baiviet` for writing-type assignments; otherwise use null so DB stores NULL
                    baiviet: form.loaibaitap === 'writing' ? (form.baiviet || null) : null,
                    thoigianlam: form.thoigianlam,
                    diemtoida: form.diemtoida,
                    thutu: form.thutu
                };
                if (form.loaibaitap === 'quiz' || form.loaibaitap === 'listening') {
                    // convert questions array to object keyed cau1,cau2...
                    const obj = {};
                    questions.forEach((q, i) => {
                        const key = q.id || `cau${i + 1}`;
                        obj[key] = { hoi: q.hoi, a: q.a, b: q.b, c: q.c, d: q.d, dapan_dung: q.dapan_dung };
                    });
                    payload.chondapan = obj;
                }
                if (form.loaibaitap === 'listening') payload.duongdan = form.duongdan;
                await updateAssignmentApi(editing.MaBaiTap || editing.mabaitap, payload);
                notifyExternal({ title: 'Thành công', message: 'Cập nhật bài tập thành công', type: 'success' });
            } else {
                const payload = {
                    tenbaitap: form.tenbaitap,
                    loaibaitap: form.loaibaitap,
                    yeucau: form.yeucau,
                    // Only send `baiviet` for writing-type assignments; otherwise use null so DB stores NULL
                    baiviet: form.loaibaitap === 'writing' ? (form.baiviet || null) : null,
                    thoigianlam: form.thoigianlam,
                    diemtoida: form.diemtoida,
                    thutu: form.thutu
                };
                if (form.loaibaitap === 'quiz' || form.loaibaitap === 'listening') {
                    const obj = {};
                    questions.forEach((q, i) => {
                        const key = q.id || `cau${i + 1}`;
                        obj[key] = { hoi: q.hoi, a: q.a, b: q.b, c: q.c, d: q.d, dapan_dung: q.dapan_dung };
                    });
                    payload.chondapan = obj;
                }
                if (form.loaibaitap === 'listening') payload.duongdan = form.duongdan;
                await createAssignment(mabaihoc, payload);
                notifyExternal({ title: 'Thành công', message: 'Tạo bài tập thành công', type: 'success' });
            }
            setShowForm(false);
            await load();
        } catch (err) {
            console.error(err);
            notifyExternal({ title: 'Lỗi', message: err.response?.data?.message || 'Thao tác thất bại', type: 'error' });
        }
    };

    const handleFileChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            setUploading(true);
            const fd = new FormData();
            fd.append('file', file);
            const res = await axios.post('/uploads?folder=audio', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
            const path = res.data?.path;
            if (path) setForm(prev => ({ ...prev, duongdan: path }));
            notifyExternal({ title: 'Tải lên thành công', message: 'File đã được tải lên.', type: 'success' });
        } catch (err) {
            console.error(err);
            notifyExternal({ title: 'Lỗi', message: 'Tải lên thất bại', type: 'error' });
        } finally {
            setUploading(false);
        }
    };

    const handleDelete = async (a) => {
        // replaced by modal form; use openDeleteModal instead
        openDeleteModal(a);
    };

    // Submissions modal state
    const [submissionsModalOpen, setSubmissionsModalOpen] = useState(false);
    const [submissionsList, setSubmissionsList] = useState([]);
    const [loadingSubs, setLoadingSubs] = useState(false);

    const openSubmissions = async (a) => {
        const mabaitap = a.MaBaiTap || a.mabaitap;
        if (!mabaitap) return;
        try {
            setLoadingSubs(true);
            setSubmissionsModalOpen(true);
            const res = await axios.get(`/submissions/assignment/${mabaitap}`);
            setSubmissionsList(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.error('Không tải được danh sách nộp:', err);
            notifyExternal({ title: 'Lỗi', message: 'Không tải được danh sách nộp.', type: 'error' });
            setSubmissionsModalOpen(false);
        } finally { setLoadingSubs(false); }
    };

    const handleGrade = async (manop) => {
        const val = prompt('Nhập điểm (số):');
        if (val === null) return;
        const score = parseFloat(val);
        if (isNaN(score)) { alert('Điểm không hợp lệ'); return; }
        const feedback = prompt('Ghi chú / nhận xét (tuỳ chọn):') || '';
        try {
            await axios.put(`/submissions/${manop}/grade`, { diemso: score, feedback });
            notifyExternal({ title: 'Thành công', message: 'Đã lưu điểm.', type: 'success' });
            // refresh list
            setSubmissionsList(prev => prev.map(s => (s.MaNopBaiTap === manop || s.manopbaitap === manop ? { ...s, DiemSo: score, NhanXet: feedback } : s)));
        } catch (err) {
            console.error('Lỗi chấm điểm:', err);
            notifyExternal({ title: 'Lỗi', message: 'Không thể lưu điểm.', type: 'error' });
        }
    };

    // Modal control for deletion
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const openDeleteModal = (a) => {
        setDeleteTarget(a);
    };

    const closeDeleteModal = () => {
        setDeleteTarget(null);
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            setDeleting(true);
            await deleteAssignmentApi(deleteTarget.MaBaiTap || deleteTarget.mabaitap);
            notifyExternal({ title: 'Đã xóa', message: 'Bài tập đã được xóa', type: 'success' });
            await load();
            closeDeleteModal();
        } catch (err) {
            console.error(err);
            notifyExternal({ title: 'Lỗi', message: 'Xóa thất bại', type: 'error' });
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="manage-container">
            <button className="btn-back" onClick={() => { if (window.history.length > 1) navigate(-1); else navigate(`/teacher/courses/${makhoahoc}/lessons`); }}>
                <FaArrowLeft /> Quay lại
            </button>
            <div className="manage-header">
                <h1>Quản lý Bài tập</h1>
                <div>
                    <button className="btn-primary btn-add" style={{ marginLeft: 8 }} onClick={openCreate}><FaPlus /> Thêm bài tập</button>
                </div>
            </div>

            <div className="courses-table">
                {assignments.length === 0 ? <div style={{ padding: 16 }}>Chưa có bài tập nào.</div> : (
                    <table>
                        <thead>
                            <tr ><th style={{ textAlign: "left" }}>Thứ tự</th><th style={{ textAlign: "left" }}>Mã</th><th style={{ textAlign: "left" }}>Tên</th><th style={{ textAlign: "left" }}>Loại</th><th style={{ textAlign: "left" }}>Hành động</th><th style={{ textAlign: "right" }}>Bài nộp</th></tr>
                        </thead>
                        <tbody>
                            {assignments.map(a => (
                                <tr key={a.MaBaiTap || a.mabaitap}>
                                    <td style={{ width: 80 }}>{(a.Thutu !== undefined && a.Thutu !== null) ? a.Thutu : '-'}</td>
                                    <td>{a.MaBaiTap || a.mabaitap}</td>
                                    <td>{a.TenBaiTap || a.tenbaitap}</td>
                                    <td>{a.LoaiBaiTap || a.loaibaitap}</td>
                                    <td className="actions">
                                        <button className="btn-edit" style={{ marginRight: -40 }} onClick={() => openEdit(a)}><FaEdit /> Sửa</button>
                                        <button className="btn-delete" onClick={() => openDeleteModal(a)}><FaTrash /> Xóa</button>
                                        <button className="btn-primary" style={{ marginRight: 8 }} onClick={() => {
                                            const lessonId = a.MaBaiHoc || a.mabaihoc || mabaihoc;
                                            const courseId = makhoahoc;
                                            const baitapId = a.MaBaiTap || a.mabaitap;
                                            if (courseId && lessonId && baitapId) {
                                                navigate(`/teacher/courses/${courseId}/lessons/${lessonId}/assignments/${baitapId}/submissions`);
                                            } else {
                                                openSubmissions(a);
                                            }
                                        }}><FaListUl /> Danh sách nộp</button>

                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Submissions modal */}
            {submissionsModalOpen && (
                <div className="session-modal-backdrop">
                    <div className="session-modal" style={{ width: '80%', maxWidth: 900 }}>
                        <h4>Danh sách nộp bài</h4>
                        {loadingSubs ? <div>Đang tải...</div> : (
                            <div style={{ maxHeight: '60vh', overflow: 'auto' }}>
                                {submissionsList.length === 0 ? <div>Chưa có nộp bài.</div> : (
                                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                        <thead>
                                            <tr><th>Người nộp</th><th>Thời gian</th><th>Điểm</th><th>Hành động</th></tr>
                                        </thead>
                                        <tbody>
                                            {submissionsList.map(s => (
                                                <tr key={s.MaNopBaiTap || s.manopbaitap}>
                                                    <td>{s.NguoiNop?.hoten || s.NguoiNop?.ten || s.manguoidung || s.manguoinop}</td>
                                                    <td>{s.ThoiGianNop || s.thoigiannop || s.createdAt}</td>
                                                    <td>{s.DiemSo !== null && s.DiemSo !== undefined ? s.DiemSo : 'Chưa chấm'}</td>
                                                    <td>
                                                        <button className="btn-primary" onClick={() => handleGrade(s.MaNopBaiTap || s.manopbaitap)}>Chấm</button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        )}
                        <div style={{ marginTop: 12, textAlign: 'right' }}>
                            <button className="session-modal-btn" onClick={() => { setSubmissionsModalOpen(false); setSubmissionsList([]); }}>Đóng</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete confirmation modal form */}
            {deleteTarget && (
                <div className="session-modal-backdrop">
                    <div className="session-modal">
                        <h4>Xác nhận xóa bài tập</h4>
                        <p>Bạn sắp xóa bài tập <strong>{deleteTarget.TenBaiTap || deleteTarget.tenbaitap || deleteTarget.MaBaiTap || deleteTarget.mabaitap}</strong>. Hành động này không thể hoàn tác. Bạn có muốn tiếp tục?</p>
                        <div className="session-modal-actions">
                            <button className="session-modal-btn" onClick={closeDeleteModal} disabled={deleting}>Hủy</button>
                            <button className="session-modal-btn primary" onClick={confirmDelete} disabled={deleting}>{deleting ? 'Đang xóa...' : 'Xác nhận xóa'}</button>
                        </div>
                    </div>
                </div>
            )}
            {
                showForm && (
                    <div className="form-container">
                        <h2>{editing ? 'Cập nhật bài tập' : 'Tạo bài tập mới'}</h2>
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label>Tên bài tập</label>
                                <input required value={form.tenbaitap} onChange={e => setForm(prev => ({ ...prev, tenbaitap: e.target.value }))} />
                            </div>
                            <div className="form-group">
                                <label>Loại</label>
                                <select value={form.loaibaitap} onChange={e => setForm(prev => ({ ...prev, loaibaitap: e.target.value }))}>
                                    <option value="writing">Tự luận</option>
                                    <option value="quiz">Trắc nghiệm</option>
                                    <option value="listening">Nghe</option>
                                    <option value="speaking">Nói</option>
                                </select>
                            </div>
                            {form.loaibaitap === 'listening' && (
                                <div className="form-group">
                                    <label>Chọn file bài nghe (tự động tải lên)</label>
                                    <div>
                                        <input type="file" accept="audio/*" onChange={handleFileChange} disabled={uploading} />
                                    </div>
                                    {uploading && <div style={{ marginTop: 8 }}>Đang tải lên...</div>}
                                    {form.duongdan && <div style={{ marginTop: 8 }}>Đường dẫn đã lưu: {form.duongdan}</div>}
                                </div>
                            )}

                            <div className="form-row">
                                <div className="form-group">
                                    <label>Thời gian làm bài (phút)</label>
                                    <input type="number" min={0} value={form.thoigianlam} onChange={e => setForm(prev => ({ ...prev, thoigianlam: parseInt(e.target.value || '0', 10) }))} />
                                </div>

                                <div className="form-group">
                                    <label>Điểm tối đa</label>
                                    <input type="number" min={0} value={form.diemtoida} onChange={e => setForm(prev => ({ ...prev, diemtoida: parseInt(e.target.value || '0', 10) }))} />
                                </div>
                                <div className="form-group">
                                    <label>Thứ tự</label>
                                    <input type="number" min={1} value={form.thutu || ''} onChange={e => setForm(prev => ({ ...prev, thutu: e.target.value === '' ? null : parseInt(e.target.value, 10) }))} />
                                </div>
                            </div>

                            {(form.loaibaitap === 'quiz' || form.loaibaitap === 'listening') && (
                                <div className="form-group">
                                    <label>Câu hỏi trắc nghiệm</label>
                                    <div className="questions-editor">
                                        {questions.map((q, idx) => (
                                            <div key={q.id || idx} className="question-card">
                                                <input placeholder={`Câu hỏi ${idx + 1}`} value={q.hoi} onChange={e => setQuestions(prev => { const copy = [...prev]; copy[idx].hoi = e.target.value; return copy; })} />
                                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                                                    <input placeholder="A" value={q.a} onChange={e => setQuestions(prev => { const copy = [...prev]; copy[idx].a = e.target.value; return copy; })} />
                                                    <input placeholder="B" value={q.b} onChange={e => setQuestions(prev => { const copy = [...prev]; copy[idx].b = e.target.value; return copy; })} />
                                                    <input placeholder="C" value={q.c} onChange={e => setQuestions(prev => { const copy = [...prev]; copy[idx].c = e.target.value; return copy; })} />
                                                    <input placeholder="D" value={q.d} onChange={e => setQuestions(prev => { const copy = [...prev]; copy[idx].d = e.target.value; return copy; })} />
                                                </div>
                                                <div style={{ marginTop: 8 }}>
                                                    <label>Đáp án đúng</label>
                                                    <select value={q.dapan_dung || ''} onChange={e => setQuestions(prev => { const copy = [...prev]; copy[idx].dapan_dung = e.target.value; return copy; })}>
                                                        <option value="">--Chọn--</option>
                                                        <option value="a">A</option>
                                                        <option value="b">B</option>
                                                        <option value="c">C</option>
                                                        <option value="d">D</option>
                                                    </select>
                                                    <button type="button" className="btn-secondary" style={{ marginLeft: 8 }} onClick={() => setQuestions(prev => prev.filter((_, i) => i !== idx))}>Xóa</button>
                                                </div>
                                            </div>
                                        ))}
                                        <div style={{ marginTop: 8 }}>
                                            <button type="button" className="btn-primary btn-add" onClick={() => setQuestions(prev => ([...prev, { id: `cau${prev.length + 1}`, hoi: '', a: '', b: '', c: '', d: '', dapan_dung: '' }]))}><FaPlus /> Thêm câu hỏi</button>
                                        </div>
                                    </div>
                                </div>
                            )}
                            <div className="form-group">
                                <label>Yêu cầu</label>
                                <textarea value={form.yeucau} onChange={e => setForm(prev => ({ ...prev, yeucau: e.target.value }))} />
                            </div>
                            <div className="form-actions">
                                <button className="btn-primary" type="submit">Lưu</button>
                                <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Hủy</button>
                            </div>
                        </form>
                    </div>
                )
            }

        </div >
    );
};

export default LessonAssignments;
