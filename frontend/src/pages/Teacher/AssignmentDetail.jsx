import React, { useEffect, useState, useRef } from 'react';
import '../../styles/AssignmentDetail.css';
import { FaArrowLeft } from 'react-icons/fa';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { fetchAssignmentDetail, submitAssignment } from '../../services/assignmentService';
import { notifyExternal } from '../../context/AuthContext';
import { useAuth } from '../../context/AuthContext';

const AssignmentDetail = () => {
    const { mabaitap } = useParams();
    const navigate = useNavigate();
    const [assignment, setAssignment] = useState(null);
    const [loading, setLoading] = useState(true);
    const [answer, setAnswer] = useState('');
    const [selectedAnswers, setSelectedAnswers] = useState({});
    const [submitting, setSubmitting] = useState(false);
    const [submission, setSubmission] = useState(null);
    const [submissionsMade, setSubmissionsMade] = useState(0);
    const [showReattemptConfirm, setShowReattemptConfirm] = useState(false);
    const [audioFile, setAudioFile] = useState(null);
    const [inProgress, setInProgress] = useState(false);
    const [remainingSeconds, setRemainingSeconds] = useState(null);
    const timerRef = useRef(null);
    const { user } = useAuth();

    const isTeacher = (() => {
        const r = user?.role;
        if (r == null) return false;
        if (typeof r === 'number') return r === 2 || r === 3;
        if (typeof r === 'string') {
            const lower = r.toLowerCase();
            return lower.includes('teacher') || lower.includes('admin') || ['2', '3'].includes(r);
        }
        return false;
    })();

    useEffect(() => {
        const load = async () => {
            try {
                setLoading(true);
                const data = await fetchAssignmentDetail(mabaitap);
                setAssignment(data);
                // ensure selectedAnswers reset
                setSelectedAnswers({});
                // fetch current user's submissions to detect if already submitted
                try {
                    const mySubs = await (await import('../../services/assignmentService')).fetchMySubmissions();
                    if (Array.isArray(mySubs)) {
                        const key = data.MaBaiTap || data.mabaitap || mabaitap;
                        const matches = mySubs.filter(s => (s.MaBaiTap || s.MaBai || s.MaBaiTapId || s.MaBaiTap) === key || s.MaBaiTap === key || s.MaBai === key);
                        setSubmissionsMade(matches.length || 0);
                        const found = matches.length ? matches[matches.length - 1] : null;
                        if (found) setSubmission(found);
                    }
                } catch (e) {
                    // ignore if not authenticated or error
                    // console.warn('Cannot fetch my submissions', e);
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        if (mabaitap) load();
    }, [mabaitap]);

    const location = useLocation();

    // start attempt (countdown) for timed assignments
    const startAttempt = () => {
        if (submission) return;
        const minutes = parseInt(assignment?.ThoiGianLam || assignment?.thoigianlam || 0);
        if (!minutes || minutes <= 0) return;
        const secs = minutes * 60;
        setRemainingSeconds(secs);
        setInProgress(true);
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = setInterval(() => {
            setRemainingSeconds(prev => {
                if (prev <= 1) {
                    clearInterval(timerRef.current);
                    setInProgress(false);
                    handleAutoSubmit();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    };

    const stopAttempt = () => {
        if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
        setInProgress(false);
        setRemainingSeconds(null);
    };

    useEffect(() => {
        // if route has ?start=1, auto-start the attempt after assignment loads
        if (assignment && !submission && location.search && location.search.includes('start=1')) {
            startAttempt();
        }
        return () => { if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; } };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [assignment]);

    // debug: log submission when present to help identify missing file path
    useEffect(() => {
        if (submission) {
            try { console.debug('Submission object:', submission); } catch (e) { }
        }
    }, [submission]);

    const formatTime = (secs) => {
        if (secs === null || secs === undefined) return '';
        const m = Math.floor(secs / 60).toString().padStart(2, '0');
        const s = Math.floor(secs % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };

    const formatDateTime = (v) => {
        if (!v) return '—';
        try {
            const d = new Date(v);
            if (isNaN(d.getTime())) return String(v);
            return d.toLocaleString('vi-VN');
        } catch (e) {
            return String(v);
        }
    };

    const handleAutoSubmit = async () => {
        try {
            setSubmitting(true);
            // stop countdown when user manually submits
            stopAttempt();
            notifyExternal({ title: 'Hết giờ', message: 'Thời gian làm bài đã kết thúc. Đang gửi đáp án hiện tại...', type: 'info' });
            const isQuiz = (assignment?.LoaiBaiTap || assignment?.loaibaitap || '').toLowerCase() === 'quiz' || !!assignment?.ChonDapAn || !!assignment?.chondapan || !!assignment?.chon_dap_an;
            const isSpeaking = ((assignment?.LoaiBaiTap || assignment?.loaibaitap || '').toLowerCase().includes('speak') || (assignment?.LoaiBaiTap || assignment?.loaibaitap || '').toLowerCase().includes('nói') || (assignment?.LoaiBaiTap || assignment?.loaibaitap || '').toLowerCase().includes('noi'));

            if (isSpeaking) {
                // allow auto-submit even without file: try to submit empty payload so backend records submission
                if (!audioFile) {
                    try {
                        await submitAssignment(mabaitap, {});
                        notifyExternal({ title: 'Đã nộp', message: 'Hết giờ — đáp án đã được gửi (không có file).', type: 'success' });
                        navigate(-1);
                        return;
                    } catch (e) {
                        notifyExternal({ title: 'Hết giờ', message: 'Bạn chưa nộp file ghi âm.', type: 'error' });
                        setSubmitting(false);
                        return;
                    }
                }
                const toBase64 = (file) => new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsDataURL(file);
                });
                const b64 = await toBase64(audioFile);
                await submitAssignment(mabaitap, { dapanfileaudio: { data: b64, filename: audioFile?.name || null, type: audioFile?.type || null } });
                notifyExternal({ title: 'Đã nộp', message: 'Hết giờ — đáp án đã được gửi.', type: 'success' });
                navigate(-1);
                return;
            }

            if (isQuiz) {
                // try to submit whatever selectedAnswers exist (may be empty)
                const payload = { dapantracnghiem: selectedAnswers };
                try {
                    await submitAssignment(mabaitap, payload);
                    notifyExternal({ title: 'Đã nộp', message: 'Hết giờ — đáp án đã được gửi.', type: 'success' });
                    navigate(-1);
                    return;
                } catch (e) {
                    notifyExternal({ title: 'Hết giờ', message: 'Hết giờ nhưng chưa có đáp án hợp lệ để gửi.', type: 'error' });
                    setSubmitting(false);
                    return;
                }
            }

            // fallback text
            if (!answer.trim()) {
                notifyExternal({ title: 'Hết giờ', message: 'Hết giờ nhưng bạn chưa nhập đáp án.', type: 'error' });
                setSubmitting(false);
                return;
            }
            await submitAssignment(mabaitap, { dapanbaiviet: answer.trim() });
            notifyExternal({ title: 'Đã nộp', message: 'Hết giờ — đáp án đã được gửi.', type: 'success' });
            navigate(-1);
        } catch (err) {
            console.error('Auto-submit error', err);
            notifyExternal({ title: 'Lỗi', message: 'Không thể tự động nộp bài.', type: 'error' });
        } finally {
            setSubmitting(false);
        }
    };

    // perform submit without navigating; allowEmptyFile will force submitting even if audio missing or answers empty
    const performSubmit = async (allowEmptyFile = false) => {
        setSubmitting(true);
        try {
            const isQuiz = (assignment?.LoaiBaiTap || assignment?.loaibaitap || '').toLowerCase() === 'quiz' || !!assignment?.ChonDapAn || !!assignment?.chondapan || !!assignment?.chon_dap_an;
            const isSpeaking = ((assignment?.LoaiBaiTap || assignment?.loaibaitap || '').toLowerCase().includes('speak') || (assignment?.LoaiBaiTap || assignment?.loaibaitap || '').toLowerCase().includes('nói') || (assignment?.LoaiBaiTap || assignment?.loaibaitap || '').toLowerCase().includes('noi'));

            if (isSpeaking) {
                if (!audioFile) {
                    if (allowEmptyFile) {
                        return await submitAssignment(mabaitap, {});
                    }
                    throw new Error('NO_AUDIO');
                }
                const toBase64 = (file) => new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsDataURL(file);
                });
                const b64 = await toBase64(audioFile);
                return await submitAssignment(mabaitap, { dapanfileaudio: { data: b64, filename: audioFile?.name || null, type: audioFile?.type || null } });
            }

            if (isQuiz) {
                const payload = { dapantracnghiem: selectedAnswers || {} };
                return await submitAssignment(mabaitap, payload);
            }

            if (!answer.trim()) {
                if (allowEmptyFile) return await submitAssignment(mabaitap, {});
                throw new Error('NO_TEXT');
            }
            return await submitAssignment(mabaitap, { dapanbaiviet: answer.trim() });
        } finally {
            setSubmitting(false);
        }
    };

    // register a global object so navbar or other components can detect active attempt and request submit
    useEffect(() => {
        window.__assignmentInProgress = window.__assignmentInProgress || {};
        // consider attempt active only when countdown running and not already submitted
        const active = !!inProgress && !submission;
        window.__assignmentInProgress.isActive = active;
        window.__assignmentInProgress.submitNow = active ? (allowEmpty = true) => performSubmit(allowEmpty) : null;
        return () => {
            if (window.__assignmentInProgress) {
                window.__assignmentInProgress.isActive = false;
                window.__assignmentInProgress.submitNow = null;
            }
        };
    }, [inProgress, submission, audioFile, selectedAnswers, answer]);

    if (loading) return <div className="assignment-container">Đang tải...</div>;
    if (!assignment) return <div className="assignment-container">Không tìm thấy bài tập</div>;

    // Normalize potential audio/video URL and detect resource type
    const duongdan = assignment.DuongDan || assignment.duongdan || '';
    const isAudioResource = !!duongdan && (/\.(mp3|wav|ogg|m4a)($|\?)/i.test(duongdan) || duongdan.startsWith('data:audio/'));
    const isVideoResource = !!duongdan && (/\.(mp4|webm|ogg)($|\?)/i.test(duongdan) || duongdan.startsWith('data:video/'));

    // If the stored path is server-relative (starts with /uploads), prefix backend origin so browser can fetch it.
    const backendBase = process.env.REACT_APP_API_BASE ? process.env.REACT_APP_API_BASE.replace(/\/api\/?$/, '') : 'http://localhost:5000';
    let mediaSrc = '';
    if (duongdan) {
        if (duongdan.startsWith('/uploads') || duongdan.startsWith('uploads')) {
            // ensure leading slash
            const p = duongdan.startsWith('/') ? duongdan : `/${duongdan}`;
            mediaSrc = backendBase + encodeURI(p);
        } else {
            mediaSrc = duongdan;
        }
    }

    // detect assignment type helpers
    const atype = (assignment.LoaiBaiTap || assignment.loaibaitap || '').toLowerCase();
    const isSpeakingType = atype.includes('speak') || atype.includes('nói') || atype.includes('speaking');
    const isListeningType = atype.includes('listen') || atype.includes('nghe') || atype.includes('listening');

    // attempt limits
    const allowedAttempts = 1;
    const remainingAttempts = Math.max(0, (allowedAttempts || 1) - (submissionsMade || 0));

    // determine submitted file name/url if available
    let submittedFileName = null;
    let submittedFileUrl = null;
    if (submission) {
        const v = submission.DapAnFileAudio || submission.dapanfileaudio || submission.dapanfile || submission.dapan || submission.dapan_file;
        if (v) {
            if (typeof v === 'string') {
                if (v.startsWith('data:')) {
                    submittedFileName = 'Đã nộp (tệp âm thanh)';
                } else if (v.startsWith('/') || v.startsWith('uploads') || v.startsWith('http')) {
                    // normalize to absolute url
                    submittedFileUrl = v.startsWith('http') ? v : (backendBase + (v.startsWith('/') ? '' : '/') + v);
                    let fname = submittedFileUrl.split('/').pop() || '';
                    const m = fname.match(/^\d+_(.+)$/);
                    if (m) fname = m[1];
                    submittedFileName = fname;
                } else {
                    submittedFileName = v.split('/').pop();
                }
            } else if (typeof v === 'object') {
                submittedFileName = v.filename || v.name || v.originalname || v.path || 'Đã nộp (tệp âm thanh)';
                if (typeof submittedFileName === 'string' && submittedFileName.startsWith('/')) {
                    submittedFileUrl = submittedFileName.startsWith('http') ? submittedFileName : (backendBase + (submittedFileName.startsWith('/') ? '' : '/') + submittedFileName);
                    let fname = submittedFileUrl.split('/').pop() || '';
                    const m = fname.match(/^\d+_(.+)$/);
                    if (m) fname = m[1];
                    submittedFileName = fname;
                }
            }
        }
    }

    const handleSubmit = async () => {
        try {
            setSubmitting(true);

            // If assignment is a quiz and has choices stored as JSON, submit selected answers
            const isQuiz = (assignment?.LoaiBaiTap || assignment?.loaibaitap || '').toLowerCase() === 'quiz' || !!assignment?.ChonDapAn || !!assignment?.chondapan || !!assignment?.chon_dap_an;

            // If assignment is speaking type
            const isSpeaking = ((assignment?.LoaiBaiTap || assignment?.loaibaitap || '').toLowerCase().includes('speak') || (assignment?.LoaiBaiTap || assignment?.loaibaitap || '').toLowerCase().includes('nói') || (assignment?.LoaiBaiTap || assignment?.loaibaitap || '').toLowerCase().includes('noi'));

            if (isSpeaking) {
                if (isTeacher) {
                    const lessonId = assignment.MaBaiHoc || assignment.MaBaiHoc;
                    const courseId = assignment.BaiHoc?.MaKhoaHoc || assignment.BaiHoc?.MaKhoaHoc;
                    window.location.href = `/teacher/courses/${courseId}/lessons/${lessonId}/assignments`;
                    return;
                }
                if (!audioFile) {
                    notifyExternal({ title: 'Lỗi', message: 'Vui lòng chọn file ghi âm để nộp.', type: 'error' });
                    setSubmitting(false);
                    return;
                }

                // Read file as base64 and submit as dapanfileaudio
                const toBase64 = (file) => new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsDataURL(file);
                });

                try {
                    const b64 = await toBase64(audioFile);
                    const payload = { dapanfileaudio: { data: b64, filename: audioFile?.name || null, type: audioFile?.type || null } };
                    const res = await submitAssignment(mabaitap, payload);
                    const score = res?.submission?.DiemSo ?? res?.submission?.diemso ?? null;
                    if (score !== null && score !== undefined) {
                        notifyExternal({ title: 'Thành công', message: `Đã nộp. Điểm: ${score}`, type: 'success' });
                    } else {
                        notifyExternal({ title: 'Thành công', message: 'Đã nộp, chờ giáo viên chấm.', type: 'success' });
                    }
                    navigate(-1);
                    return;
                } catch (e) {
                    console.error('Lỗi đọc file:', e);
                    notifyExternal({ title: 'Lỗi', message: 'Không thể đọc file ghi âm.', type: 'error' });
                    setSubmitting(false);
                    return;
                }
            }

            if (isQuiz) {
                if (!selectedAnswers || Object.keys(selectedAnswers).length === 0) {
                    notifyExternal({ title: 'Lỗi', message: 'Vui lòng chọn ít nhất một đáp án.', type: 'error' });
                    setSubmitting(false);
                    return;
                }
                // payload key expected by backend: dapantracnghiem
                const payload = { dapantracnghiem: selectedAnswers };
                try {
                    const res = await submitAssignment(mabaitap, payload);
                    const score = res?.submission?.DiemSo ?? res?.submission?.diemso ?? null;
                    if (score !== null && score !== undefined) {
                        notifyExternal({ title: 'Thành công', message: `Đã nộp. Điểm: ${score}/${assignment.DiemToiDa || assignment.diemtoida || 10}`, type: 'success' });
                    } else {
                        notifyExternal({ title: 'Thành công', message: 'Đã nộp, chờ giáo viên chấm.', type: 'success' });
                    }
                    navigate(-1);
                    return;
                } catch (e) {
                    console.error(e);
                    notifyExternal({ title: 'Lỗi', message: e.response?.data?.message || 'Nộp bài thất bại', type: 'error' });
                    setSubmitting(false);
                    return;
                }
            }

            // Fallback: text submission
            if (!answer.trim()) {
                notifyExternal({ title: 'Lỗi', message: 'Vui lòng nhập đáp án.', type: 'error' });
                setSubmitting(false);
                return;
            }
            const payload = { dapanbaiviet: answer.trim() };
            try {
                const res = await submitAssignment(mabaitap, payload);
                const score = res?.submission?.DiemSo ?? res?.submission?.diemso ?? null;
                if (score !== null && score !== undefined) {
                    notifyExternal({ title: 'Thành công', message: `Đã nộp. Điểm: ${score}`, type: 'success' });
                } else {
                    notifyExternal({ title: 'Thành công', message: 'Đã nộp, chờ giáo viên chấm.', type: 'success' });
                }
                navigate(-1);
            } catch (err) {
                console.error(err);
                notifyExternal({ title: 'Lỗi', message: err.response?.data?.message || 'Nộp bài thất bại', type: 'error' });
                setSubmitting(false);
                return;
            }
        } catch (err) {
            console.error(err);
            notifyExternal({ title: 'Lỗi', message: err.response?.data?.message || 'Nộp bài thất bại', type: 'error' });
        } finally {
            setSubmitting(false);
        }
    };

    const handleReattempt = async () => {
        if (!submission) return;
        setShowReattemptConfirm(true);
    };

    const confirmReattempt = async (confirm) => {
        setShowReattemptConfirm(false);
        if (!confirm) return;
        try {
            setSubmitting(true);
            // delete existing submission on server
            const manop = submission.MaNopBaiTap || submission.manopbaitap || submission.MaNop || submission.id;
            if (!manop) throw new Error('Không xác định được mã nộp bài.');
            await (await import('../../services/assignmentService')).deleteSubmission(manop);
            // clear local state so user can attempt again
            setSubmission(null);
            setAudioFile(null);
            setSelectedAnswers({});
            setAnswer('');
            setSubmissionsMade(prev => Math.max(0, (prev || 0) - 1));
            notifyExternal({ title: 'Sẵn sàng làm lại', message: 'Dữ liệu lần nộp trước đã bị xóa. Bạn có thể làm lại.', type: 'success' });
            // if timed assignment, start attempt immediately
            if (assignment?.ThoiGianLam) startAttempt();
        } catch (e) {
            console.error('Lỗi khi xóa nộp bài:', e);
            notifyExternal({ title: 'Lỗi', message: e.response?.data?.message || e.message || 'Không thể xóa nộp bài.', type: 'error' });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="assignment-container">
            <div className="assignment-header">
                <div className="assignment-left">
                    {(isTeacher || submission) && (
                        <button className="btn-back" onClick={() => {
                            const lessonId = assignment.MaBaiHoc || assignment.mabaihoc || assignment.MaBaiHoc;
                            const courseId = assignment.BaiHoc?.MaKhoaHoc || assignment.BaiHoc?.makhoahoc || assignment.BaiHoc?.MaKhoaHoc;
                            // prefer history back when possible (go to previous page)
                            try {
                                if (window && window.history && window.history.length > 1) {
                                    navigate(-1);
                                    return;
                                }
                            } catch (e) {
                                // ignore and fallback
                            }
                            // fallback: teacher assignments if teacher, else course page or home
                            if (isTeacher && courseId && lessonId) {
                                navigate(`/teacher/courses/${courseId}/lessons/${lessonId}/assignments`);
                                return;
                            }
                            if (courseId) {
                                navigate(`/courses/${courseId}`);
                                return;
                            }
                            navigate('/');
                        }}>
                            <FaArrowLeft /> Quay lại
                        </button>
                    )}
                    <h2>{assignment.TenBaiTap || assignment.tenbaitap}</h2>
                    <div className="assignment-meta">
                        <p><strong>Loại:</strong> {assignment.LoaiBaiTap || assignment.loaibaitap}</p>
                        <p><strong>Thời gian (phút):</strong> {assignment.ThoiGianLam || assignment.thoigianlam || '—'}</p>
                        <p><strong>Điểm tối đa:</strong> {assignment.DiemToiDa || assignment.diemtoida || 10}</p>
                        {!isTeacher && assignment.ThoiGianLam && !submission && (
                            <div style={{ marginTop: 8 }}>
                                {!inProgress ? (
                                    <button className="btn-primary" onClick={startAttempt}>Bắt đầu làm bài</button>
                                ) : (
                                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                        <span className="status-chip status-pending">Thời gian còn: {formatTime(remainingSeconds)}</span>
                                        <button className="btn-primary" onClick={handleSubmit} disabled={submitting}>{submitting ? 'Đang nộp...' : 'Nộp ngay'}</button>
                                    </div>
                                )}
                            </div>
                        )}
                        {/* remaining time shown in header controls; no duplicate line here */}
                    </div>
                    {submission && (
                        <div style={{ marginTop: 8 }}>
                            <p><strong>Thời gian nộp:</strong> {formatDateTime(submission.ThoiGianNop || submission.thoigiannop || submission.ThoiGian || submission.thoiGiannop || submission.createdAt || submission.created_at)}</p>
                            <p><strong>Điểm đạt được:</strong> {submission.DiemSo !== null && submission.DiemSo !== undefined ? `${submission.DiemSo}/${assignment.DiemToiDa || assignment.diemtoida || 10}` : 'Chưa chấm'}</p>
                            <p><strong>Trạng thái nộp:</strong> Đã nộp</p>
                            <p><strong>Trạng thái chấm:</strong> {submission.DiemSo !== null && submission.DiemSo !== undefined ? 'Đã chấm' : 'Chưa chấm'}</p>
                            <p><strong>Nhận xét của giáo viên:</strong> {submission.NhanXet || submission.GhiChuGiaoVien || submission.ghichu_giaovien || submission.feedback || 'Chưa có nhận xét'}</p>
                        </div>
                    )}
                    {/* Reattempt confirm modal */}
                    {showReattemptConfirm && (
                        <div className="session-modal-backdrop">
                            <div className="session-modal">
                                <h4>Xác nhận làm lại</h4>
                                <p>Nếu bạn làm lại, dữ liệu lần nộp trước sẽ bị xóa. Bạn có muốn tiếp tục?</p>
                                <div className="session-modal-actions">
                                    <button className="session-modal-btn" onClick={() => confirmReattempt(false)}>Hủy</button>
                                    <button className="session-modal-btn primary" onClick={() => confirmReattempt(true)}>Xác nhận và làm lại</button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
                {/* Hide right-hand requirements card for speaking assignments (we'll show file info near chooser) */}
                {!isSpeakingType && (
                    <div className="assignment-right">
                        <div className="assignment-card">
                            <h4>Yêu cầu</h4>
                            <p style={{ margin: 0 }}>{assignment.YeuCau || assignment.yeucau || 'Không có'}</p>
                        </div>
                    </div>
                )}

                {/* Retry not supported: default to single attempt */}
                {submission && (Number(submissionsMade || 0) < 1) && (
                    <div style={{ marginTop: 12 }}>
                        <button className="btn-back" onClick={handleReattempt} disabled={submitting}>Làm lại</button>
                    </div>
                )}
            </div>

            {/* Requirements are shown in the right-hand card to avoid duplication */}

            {(assignment.BaiViet || assignment.baiviet) && (
                <div style={{ marginTop: 12 }}>
                    <h4>Đề bài</h4>
                    <div className="assignment-content">{assignment.BaiViet || assignment.baiviet}</div>
                </div>
            )}

            {/* If there's an audio or video resource for this assignment, show player */}
            {isAudioResource && (
                <div style={{ marginTop: 12 }} className="assignment-card">
                    <h4>Bài nghe</h4>
                    <audio className="audio-player" controls src={mediaSrc || duongdan} />
                </div>
            )}
            {isVideoResource && (
                <div style={{ marginTop: 12 }} className="assignment-card">
                    <h4>File media</h4>
                    <video className="audio-player" controls src={mediaSrc || duongdan} />
                </div>
            )}

            {/* If assignment is a quiz (ChonDapAn JSON) render choices, else show text submission */}
            {((assignment.ChonDapAn || assignment.chondapan) || ((assignment.LoaiBaiTap || assignment.loaibaitap) && (assignment.LoaiBaiTap || assignment.loaibaitap).toLowerCase() === 'quiz')) ? (
                <div style={{ marginTop: 16 }}>
                    <h4>Trắc nghiệm</h4>
                    {(() => {
                        // Normalize potential quiz JSON stored in different fields
                        let quiz = assignment.ChonDapAn || assignment.chondapan || assignment.chon_dap_an || assignment.chondapan;
                        if (!quiz && assignment.chon_dap_an_string) {
                            try { quiz = JSON.parse(assignment.chon_dap_an_string); } catch (e) { quiz = null; }
                        }
                        if (typeof quiz === 'string') {
                            try { quiz = JSON.parse(quiz); } catch (e) { quiz = null; }
                        }
                        if (!quiz) return <p>Không có câu hỏi trắc nghiệm.</p>;

                        return (
                            <div className="quiz-list">
                                {Object.entries(quiz).map(([key, q]) => (
                                    <div key={key} className="quiz-item" style={{ marginBottom: 12, padding: 10, borderRadius: 8, background: '#fff' }}>
                                        <div style={{ fontWeight: 600 }}>{q.hoi || q.question || key}</div>
                                        <div style={{ marginTop: 8 }}>
                                            {['a', 'b', 'c', 'd', 'e'].map(opt => (
                                                q[opt] ? (
                                                    <label key={opt} style={{ display: 'block', marginBottom: 6 }}>
                                                        <input
                                                            type="radio"
                                                            name={key}
                                                            value={opt}
                                                            checked={selectedAnswers[key] === opt}
                                                            onChange={() => setSelectedAnswers(prev => ({ ...prev, [key]: opt }))}
                                                            style={{ marginRight: 8 }}
                                                            disabled={!!submission}
                                                        />
                                                        {q[opt]}
                                                    </label>
                                                ) : null
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        );
                    })()}

                    <div style={{ marginTop: 8 }}>
                        {isTeacher ? (
                            <button className="btn-primary btn-add" onClick={() => {
                                // navigate teacher to assignment management for this lesson
                                const lessonId = assignment.MaBaiHoc || assignment.MaBaiTap;
                                const courseId = assignment.BaiHoc?.MaKhoaHoc || assignment.BaiHoc?.MaKhoaHoc;
                                window.location.href = `/teacher/courses/${courseId}/lessons/${lessonId}/assignments`;
                            }}>Chỉnh sửa bài tập</button>
                        ) : (
                            !inProgress && (
                                <button className="btn-primary" onClick={handleSubmit} disabled={submitting || !!submission}>{submitting ? 'Đang nộp...' : (submission ? 'Đã nộp' : 'Nộp bài')}</button>
                            )
                        )}
                    </div>
                </div>
            ) : (
                // Determine if assignment is speaking type
                ((assignment.LoaiBaiTap || assignment.loaibaitap) && (assignment.LoaiBaiTap || assignment.loaibaitap).toLowerCase().includes('speak')) ? (
                    <div style={{ marginTop: 16 }}>
                        <h4>Yêu cầu</h4>
                        <p>{assignment.YeuCau || assignment.yeucau || 'Không có yêu cầu.'}</p>
                        <div style={{ marginTop: 8 }}>
                            <label>Nộp bài tập (file ghi âm mp3/wav):</label>
                            {submission ? (
                                // when already submitted, show filename (or generic) instead of file chooser
                                submittedFileName ? (
                                    <div style={{ marginTop: 6 }} className="submitted-file">File đã nộp: {submittedFileUrl ? (<a href={submittedFileUrl} download target="_blank" rel="noreferrer">{submittedFileName}</a>) : (<strong>{submittedFileName}</strong>)}</div>
                                ) : (
                                    <div style={{ marginTop: 6 }} className="submitted-file"><strong></strong></div>
                                )
                            ) : (
                                <>
                                    <input type="file" accept="audio/*" onChange={(e) => setAudioFile(e.target.files?.[0] || null)} />
                                    <div style={{ marginTop: 6 }}>
                                        {audioFile ? (
                                            <div className="submitted-file">Tệp đã chọn: <strong>{audioFile.name}</strong></div>
                                        ) : null}
                                    </div>
                                </>
                            )}
                        </div>
                        <div style={{ marginTop: 8 }}>
                            {isTeacher ? (
                                <button className="btn-primary btn-add" onClick={() => {
                                    const lessonId = assignment.MaBaiHoc || assignment.MaBaiTap;
                                    const courseId = assignment.BaiHoc?.MaKhoaHoc || assignment.BaiHoc?.MaKhoaHoc;
                                    window.location.href = `/teacher/courses/${courseId}/lessons/${lessonId}/assignments`;
                                }}>Chỉnh sửa bài tập</button>
                            ) : (
                                !inProgress && (
                                    <button className="btn-primary" onClick={handleSubmit} disabled={submitting || !!submission}>{submitting ? 'Đang nộp...' : (submission ? 'Đã nộp' : 'Nộp bài tập')}</button>
                                )
                            )}
                        </div>
                    </div>
                ) : (
                    <div style={{ marginTop: 16 }}>
                        <h4>Gửi đáp án (tự luận)</h4>
                        <textarea rows={8} value={answer} onChange={(e) => setAnswer(e.target.value)} style={{ width: '100%' }} disabled={!!submission} />
                        <div style={{ marginTop: 8 }}>
                            {isTeacher ? (
                                <button className="btn-primary btn-add" onClick={() => {
                                    const lessonId = assignment.MaBaiHoc || assignment.mabaihoc || assignment.MaBaiHoc;
                                    const courseId = assignment.BaiHoc?.MaKhoaHoc || assignment.BaiHoc?.MaKhoaHoc;
                                    window.location.href = `/teacher/courses/${courseId}/lessons/${lessonId}/assignments`;
                                }}>Chỉnh sửa bài tập</button>
                            ) : (
                                !inProgress && (
                                    <button className="btn-primary" onClick={handleSubmit} disabled={submitting || !!submission}>{submitting ? 'Đang nộp...' : (submission ? 'Đã nộp' : 'Nộp bài')}</button>
                                )
                            )}
                        </div>
                    </div>
                )
            )}
        </div>
    );
};

export default AssignmentDetail;
