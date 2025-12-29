import React, { useEffect, useState, useRef } from 'react';
import '../../styles/AssignmentDetail.css';
import '../../styles/LessonView.css';
import { FaArrowLeft } from 'react-icons/fa';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { fetchAssignmentDetail, submitAssignment } from '../../services/assignmentService';
import axios from '../../services/axios';
import { fetchAssignmentAnswers, postAssignmentAnswer } from '../../services/answerService';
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
    const [showReattemptConfirm, setShowReattemptConfirm] = useState(false);
    const [gradeInput, setGradeInput] = useState('');
    const [feedbackInput, setFeedbackInput] = useState('');
    const [grading, setGrading] = useState(false);
    const [audioFile, setAudioFile] = useState(null);
    const [inProgress, setInProgress] = useState(false);
    const [remainingSeconds, setRemainingSeconds] = useState(null);
    const timerRef = useRef(null);
    const { user, isAuthenticated } = useAuth();
    // normalize current user id for ownership checks
    const currentUserId = user?.id || user?.manguoidung || user?.MaNguoiDung || null;

    const isTeacher = (() => {
        // Support multiple shapes coming from backend/localStorage: role, quyen, MaQuyen, TenQuyen, roleId, etc.
        const candidate = user?.role ?? user?.quyen ?? user?.MaQuyen ?? user?.MaQuyenId ?? user?.roleId ?? user?.permission ?? user?.TenQuyen ?? user?.role_name;
        if (candidate == null) return false;
        if (typeof candidate === 'number') return candidate === 2 || candidate === 3;
        if (typeof candidate === 'string') {
            const lower = candidate.toLowerCase();
            return lower.includes('teacher') || lower.includes('admin') || lower.includes('giangvien') || ['2', '3', 'gv', 'admin'].includes(lower);
        }
        if (Array.isArray(candidate)) return candidate.some(x => String(x).toLowerCase().includes('teacher') || ['2', '3'].includes(String(x)));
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
                        const found = mySubs.find(s => (s.MaBaiTap || s.MaBai || s.MaBaiTapId || s.MaBaiTap) === key || s.MaBaiTap === key || s.MaBai === key) || null;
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

    // when a submission appears, refresh assignment/submission from server
    useEffect(() => {
        if (!submission) return;
        refreshStateFromServer().catch(() => { });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [submission]);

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

    // If route contains ?manop=..., fetch that submission and open it automatically
    useEffect(() => {
        if (!assignment || !location.search) return;
        try {
            const params = new URLSearchParams(location.search);
            const manop = params.get('manop');
            if (!manop) return;
            (async () => {
                try {
                    const res = await axios.get(`/submissions/${manop}`);
                    if (res && res.data) {
                        setSubmission(res.data);
                        // ensure latest assignment/submission state
                        try { await refreshStateFromServer(); } catch (e) { }
                    }
                } catch (e) {
                    console.warn('Không thể tải chi tiết nộp bài từ manop:', manop, e);
                }
            })();
        } catch (e) { /* ignore */ }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [assignment, location.search]);

    // debug: log submission when present to help identify missing file path
    useEffect(() => {
        if (submission) {
            try { console.debug('Submission object:', submission); } catch (e) { }
        }
    }, [submission]);

    // When viewing a submission, populate UI state so submitted answers display
    useEffect(() => {
        if (!submission) return;
        try {
            // populate essay answer
            const essay = submission.DapAnBaiViet || submission.dapanbaiviet || submission.DapAn || submission.dapan || null;
            if (essay && typeof essay === 'string') setAnswer(essay);

            // populate MCQ answers (may be stored as JSON string or object)
            let mcq = submission.DapAnTracNghiem || submission.dapantracnghiem || submission.DapAnTracNghiem || submission.dapantracnghiem;
            if (mcq) {
                if (typeof mcq === 'string') {
                    try { mcq = JSON.parse(mcq); } catch (e) { mcq = null; }
                }
            }

            if (mcq && typeof mcq === 'object' && assignment) {
                // normalize: assignment quiz keys may be 'cau1' while stored keys could be '1' or vice versa
                const normalized = {};
                // extract quiz keys from assignment
                let rawQuiz = assignment.ChonDapAn || assignment.chondapan || assignment.chon_dap_an || null;
                if (typeof rawQuiz === 'string') {
                    try { rawQuiz = JSON.parse(rawQuiz); } catch (e) { rawQuiz = null; }
                }
                const quizKeys = rawQuiz && typeof rawQuiz === 'object' ? Object.keys(rawQuiz) : [];
                // helper to try multiple candidate keys
                const candidatesFor = (qkey) => {
                    const cands = [qkey];
                    // if qkey like 'cauN', add 'N'
                    const m = String(qkey).match(/cau(\d+)/i);
                    if (m) cands.push(m[1]);
                    // also try stripping non-digits
                    const digits = String(qkey).replace(/\D+/g, '');
                    if (digits && !cands.includes(digits)) cands.push(digits);
                    return cands;
                };

                quizKeys.forEach(qk => {
                    const cands = candidatesFor(qk);
                    for (const cand of cands) {
                        if (Object.prototype.hasOwnProperty.call(mcq, cand)) {
                            normalized[qk] = mcq[cand];
                            break;
                        }
                    }
                    // fallback: if mcq has same key
                    if (!normalized[qk] && Object.prototype.hasOwnProperty.call(mcq, qk)) normalized[qk] = mcq[qk];
                });

                // if no quizKeys (unexpected), just copy mcq as-is
                const finalMap = (quizKeys.length ? normalized : mcq);
                setSelectedAnswers(finalMap);
            }

            // ensure submitted audio filename is visible: handled by existing submittedFileName logic which reads submission.DapAnFileAudio
        } catch (e) {
            console.warn('Failed to populate submitted answers', e);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [submission, assignment]);

    useEffect(() => {
        // populate grade/feedback inputs when submission changes
        if (!submission) { setGradeInput(''); setFeedbackInput(''); return; }
        const g = submission.DiemSo ?? submission.diemso ?? '';
        const f = submission.NhanXet || submission.GhiChuGiaoVien || submission.ghichu_giaovien || submission.feedback || '';
        setGradeInput(g !== null && g !== undefined ? String(g) : '');
        setFeedbackInput(f || '');
    }, [submission]);

    // Answers (GiaiDapBaiTap) state
    const [answers, setAnswers] = useState([]);
    const [answerText, setAnswerText] = useState('');
    const [replyOpen, setReplyOpen] = useState({});
    const [replyText, setReplyText] = useState({});
    const [postingAnswer, setPostingAnswer] = useState({});

    useEffect(() => {
        const loadAnswers = async () => {
            if (!assignment) return;
            try {
                const res = await fetchAssignmentAnswers(assignment.MaBaiTap || assignment.mabaitap || mabaitap);
                // Build nested tree from flat list using MaGiaiDapGoc as parent reference
                const arr = Array.isArray(res) ? res : [];
                const buildAnswerTree = (flat) => {
                    const map = {};
                    const roots = [];
                    // normalize all nodes first
                    flat.forEach(item => {
                        const n = normalizeAnswer(item);
                        map[String(n.MaGiaiDap)] = n;
                    });
                    // attach children
                    flat.forEach(item => {
                        const id = String(item.MaGiaiDap || item.magiaidap || item.id);
                        const parent = item.MaGiaiDapGoc || item.magiaidapgoc || item.MaGiaiDapGoc || item.MaGiaiDapCha || null;
                        const node = map[id];
                        if (!node) return;
                        if (parent && map[String(parent)]) {
                            map[String(parent)].Replies = map[String(parent)].Replies || [];
                            map[String(parent)].Replies.push(node);
                        } else {
                            roots.push(node);
                        }
                    });
                    // sort roots and replies by NgayTao descending
                    const sortDesc = (a, b) => new Date(b.NgayTao || b.ngaytao || 0) - new Date(a.NgayTao || a.ngaytao || 0);
                    const sortTree = (nodes) => {
                        nodes.sort(sortDesc);
                        nodes.forEach(n => { if (n.Replies && n.Replies.length) sortTree(n.Replies); });
                    };
                    sortTree(roots);
                    return roots;
                };

                setAnswers(buildAnswerTree(arr));
            } catch (e) {
                console.warn('Không tải được giải đáp:', e);
            }
        };
        if (assignment) loadAnswers();
    }, [assignment, submission]);

    const normalizeAnswer = (item) => {
        if (!item) return item;
        const id = item.MaGiaiDap || item.magiaidap || item.id;
        const user = item.NguoiDung || item.user || {};
        return {
            MaGiaiDap: String(id),
            MaBaiTap: item.MaBaiTap || item.mabaitap,
            MaGiaiDapGoc: item.MaGiaiDapGoc || item.magiaidapgoc || null,
            manguoidung: item.manguoidung,
            NoiDung: item.NoiDung || item.noidung,
            NgayTao: item.NgayTao || item.ngaytao,
            NguoiDung: {
                manguoidung: user.manguoidung,
                hoten: user.hoten,
                avatar: user.avatar
            },
            Replies: Array.isArray(item.Replies) ? item.Replies.map(r => normalizeAnswer(r)) : []
        };
    };

    const insertReplyToTree = (nodes, parentId, created) => {
        const resolvedRoot = String(created?.MaGiaiDapGoc || created?.magiaidapgoc || '');
        const getId = (n) => String(n?.MaGiaiDap || n?.magiaidap || n?.MaBinhLuan || n?.mabinhluan || n?.id || '');

        const tryInsert = (target) => {
            if (!target) return false;
            for (let node of nodes) {
                const id = getId(node);
                if (id === target) {
                    node.Replies = node.Replies || [];
                    node.Replies.unshift(created);
                    return true;
                }
                if (node.Replies && node.Replies.length) {
                    if (insertReplyToTree(node.Replies, target, created)) return true;
                }
            }
            return false;
        };

        // 1) Try to insert under the original root id returned by server (MaGiaiDapGoc)
        if (resolvedRoot && tryInsert(resolvedRoot)) return true;
        // 2) Try to insert under the immediate parentId the UI used to post
        if (parentId && tryInsert(String(parentId))) return true;
        // 3) Try alternative id fields (loose matching) by scanning flat nodes
        const allIds = JSON.stringify(nodes.map(n => getId(n)));
        if (resolvedRoot && allIds.includes(resolvedRoot) && tryInsert(resolvedRoot)) return true;

        // Not found — caller will fallback to prepend as top-level. Log a debug hint.
        try { console.debug('insertReplyToTree: could not find target, resolvedRoot, parentId', resolvedRoot, parentId); } catch (e) { }
        return false;
    };

    const renderAnswer = (c, depth = 0) => {
        const id = c.MaGiaiDap || c.magiaidap;
        const isReplyOpen = !!replyOpen[id];
        const isOwner = !!(c?.manguoidung && currentUserId && String(c.manguoidung) === String(currentUserId));
        const canManage = isOwner || isTeacher;
        return (
            <div key={id} className={depth > 0 ? 'comment-reply' : 'comment-item'}>
                <div className="comment-avatar">
                    {c?.NguoiDung?.avatar ? <img src={c.NguoiDung.avatar} alt={c.NguoiDung.hoten || 'avatar'} /> : <div style={{ width: 56, height: 56 }} />}
                </div>
                <div className="comment-content">
                    <div className="comment-header">
                        <span className="comment-user">{c?.NguoiDung?.hoten || 'Người dùng'}</span>
                        <span className="comment-time">{new Date(c.NgayTao || c.ngaytao || Date.now()).toLocaleString()}</span>
                    </div>
                    <p className="comment-text">{c.NoiDung || c.noidung}</p>

                    <div className="comment-actions">
                        {isAuthenticated && (
                            <>
                                <button className="btn-reply" onClick={() => setReplyOpen(prev => ({ ...prev, [id]: !prev[id] }))}>
                                    Trả lời
                                </button>
                                {canManage && (
                                    <>
                                        <button className="btn-reply" style={{ marginLeft: 8 }} onClick={async () => {
                                            const ok = window.confirm('Bạn có chắc muốn xóa giải đáp này?');
                                            if (!ok) return;
                                            try {
                                                await (await import('../../services/answerService')).deleteAssignmentAnswer(id);
                                                setAnswers(prev => prev.filter(x => String(x.MaGiaiDap || x.magiaidap || x.id) !== String(id)));
                                            } catch (e) { console.error('Xóa lỗi', e); }
                                        }}>Xóa</button>
                                    </>
                                )}
                            </>
                        )}
                    </div>

                    {isReplyOpen && (
                        <div className="reply-box">
                            <textarea
                                value={replyText[id] || ''}
                                onChange={(e) => setReplyText(prev => ({ ...prev, [id]: e.target.value }))}
                                rows={2}
                                placeholder="Viết phản hồi..."
                            />
                            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                                <button
                                    className="btn-send-comment"
                                    disabled={postingAnswer[id]}
                                    onClick={async () => {
                                        const parentId = id;
                                        const text = (replyText[parentId] || '').trim();
                                        if (!text) return;
                                        try {
                                            setPostingAnswer(prev => ({ ...prev, [parentId]: true }));
                                            const created = await postAssignmentAnswer(assignment.MaBaiTap || assignment.mabaitap || mabaitap, text, parentId);
                                            const norm = normalizeAnswer(created);
                                            setAnswers(prev => {
                                                const copy = JSON.parse(JSON.stringify(prev || []));
                                                if (!insertReplyToTree(copy, parentId, norm)) {
                                                    copy.unshift(norm);
                                                }
                                                return copy;
                                            });
                                            setReplyText(prev => ({ ...prev, [parentId]: '' }));
                                            setReplyOpen(prev => ({ ...prev, [parentId]: false }));
                                        } catch (e) {
                                            console.error('Lỗi khi gửi reply', e);
                                        } finally {
                                            setPostingAnswer(prev => ({ ...prev, [parentId]: false }));
                                        }
                                    }}
                                >
                                    Gửi
                                </button>
                                <button className="btn-reply" onClick={() => setReplyOpen(prev => ({ ...prev, [id]: false }))}>Hủy</button>
                                {canManage && (
                                    <button className="btn-secondary" style={{ marginLeft: 8 }} onClick={async () => {
                                        const txt = prompt('Sửa nội dung:', c.NoiDung || c.noidung || '');
                                        if (txt === null) return;
                                        const newText = (txt || '').trim();
                                        if (!newText) return alert('Nội dung rỗng.');
                                        try {
                                            const updated = await (await import('../../services/answerService')).updateAssignmentAnswer(id, newText);
                                            setAnswers(prev => prev.map(x => (String(x.MaGiaiDap || x.magiaidap || x.id) === String(id) ? updated : x)));
                                        } catch (e) { console.error('Cập nhật lỗi', e); }
                                    }}>Sửa</button>
                                )}
                            </div>
                        </div>
                    )}

                    {Array.isArray(c.Replies) && c.Replies.length > 0 && (
                        <div className="replies-list">
                            {c.Replies.map(r => renderAnswer(r, depth + 1))}
                        </div>
                    )}
                </div>
            </div>
        );
    };

    // Refresh assignment & user's submissions from server (authoritative counts)
    const refreshStateFromServer = async () => {
        try {
            const fresh = await fetchAssignmentDetail(mabaitap);
            if (fresh) setAssignment(fresh);
        } catch (e) {
            // ignore
        }
        try {
            const mySubs = await (await import('../../services/assignmentService')).fetchMySubmissions();
            if (Array.isArray(mySubs)) {
                const key = mabaitap || (assignment?.MaBaiTap || assignment?.mabaitap);
                const matches = mySubs.filter(s => (s.MaBaiTap || s.MaBai || s.MaBaiTapId || s.MaBai) == key || s.MaBaiTap == key || s.MaBai == key);
                const found = matches.length ? matches[matches.length - 1] : null;
                setSubmission(found);
            }
        } catch (e) {
            // ignore
        }
    };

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
                        const res = await submitAssignment(mabaitap, {});
                        await refreshStateFromServer();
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
                {
                    const payload = { dapanfileaudio: { data: b64, filename: audioFile?.name || null, type: audioFile?.type || null } };
                    const res = await submitAssignment(mabaitap, payload);
                    await refreshStateFromServer();
                }
                notifyExternal({ title: 'Đã nộp', message: 'Hết giờ — đáp án đã được gửi.', type: 'success' });
                navigate(-1);
                return;
            }

            if (isQuiz) {
                // try to submit whatever selectedAnswers exist (may be empty)
                const payload = { dapantracnghiem: selectedAnswers };
                try {
                    const res = await submitAssignment(mabaitap, payload);
                    await refreshStateFromServer();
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
            const res = await submitAssignment(mabaitap, { dapanbaiviet: answer.trim() });
            await refreshStateFromServer();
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
                        const res = await submitAssignment(mabaitap, {});
                        if (res?.submission) setSubmission(res.submission);
                        return res;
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
                {
                    const payload = { dapanfileaudio: { data: b64, filename: audioFile?.name || null, type: audioFile?.type || null } };
                    const res = await submitAssignment(mabaitap, payload);
                    if (res?.submission) setSubmission(res.submission);
                    return res;
                }
            }

            if (isQuiz) {
                const payload = { dapantracnghiem: selectedAnswers || {} };
                const res = await submitAssignment(mabaitap, payload);
                if (res?.submission) setSubmission(res.submission);
                return res;
            }

            if (!answer.trim()) {
                if (allowEmptyFile) {
                    const res = await submitAssignment(mabaitap, {});
                    if (res?.submission) setSubmission(res.submission);
                    return res;
                }
                throw new Error('NO_TEXT');
            }
            {
                const res = await submitAssignment(mabaitap, { dapanbaiviet: answer.trim() });
                if (res?.submission) setSubmission(res.submission);
                return res;
            }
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
                    // try to remove timestamp prefix like '163..._originalname.ext'
                    let fname = submittedFileUrl.split('/').pop() || '';
                    const m = fname.match(/^\d+_(.+)$/);
                    if (m) fname = m[1];
                    submittedFileName = fname;
                } else {
                    submittedFileName = v.split('/').pop();
                }
            } else if (typeof v === 'object') {
                // If backend/DB stored object form, try common fields
                submittedFileName = v.filename || v.name || v.originalname || v.path || 'Đã nộp (tệp âm thanh)';
                if (typeof submittedFileName === 'string' && submittedFileName.startsWith('/')) {
                    // if path, make url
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
                    if (res?.submission) setSubmission(res.submission);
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
                    if (res?.submission) setSubmission(res.submission);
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
                if (res?.submission) setSubmission(res.submission);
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
            // refetch user's submissions to get authoritative count
            try {
                const mySubs = await (await import('../../services/assignmentService')).fetchMySubmissions();
                if (Array.isArray(mySubs)) {
                    const key = assignment?.MaBaiTap || assignment?.mabaitap || mabaitap;
                    const matches = mySubs.filter(s => (s.MaBaiTap || s.MaBai || s.MaBaiTapId || s.MaBaiTap) === key || s.MaBaiTap === key || s.MaBai === key);
                } else {
                }
            } catch (e) {
            }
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
                    {isTeacher && (
                        <div style={{ marginTop: 6, marginBottom: 6, padding: '6px 10px', background: '#fff7ed', border: '1px solid #ffedd5', borderRadius: 6, color: '#92400e', display: 'inline-block' }}>
                            Bạn đang xem với quyền Giáo viên/Quản trị — pane chấm điểm hiển thị khi có bản nộp của học viên.
                        </div>
                    )}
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
                    {/* <div style={{ marginTop: 8 }}>
                        <p style={{ margin: 0 }}><strong>Số lần được làm:</strong> 1</p>
                    </div> */}
                    {submission && (
                        <div style={{ marginTop: 8 }}>
                            <p><strong>Thời gian nộp:</strong> {formatDateTime(submission.ThoiGianNop || submission.thoigiannop || submission.ThoiGian || submission.thoiGiannop || submission.createdAt || submission.created_at)}</p>
                            <p><strong>Điểm đạt được:</strong> {submission.DiemSo !== null && submission.DiemSo !== undefined ? `${submission.DiemSo}/${assignment.DiemToiDa || assignment.diemtoida || 10}` : 'Chưa chấm'}</p>
                            <p><strong>Trạng thái nộp:</strong> Đã nộp</p>
                            <p><strong>Trạng thái chấm:</strong> {submission.DiemSo !== null && submission.DiemSo !== undefined ? 'Đã chấm' : 'Chưa chấm'}</p>
                            {/* Show teacher feedback to student and teacher */}
                            <p><strong>Nhận xét của giáo viên:</strong> {submission.NhanXet || submission.GhiChuGiaoVien || submission.ghichu_giaovien || submission.feedback || 'Chưa có nhận xét'}</p>
                            {isTeacher && (
                                <div style={{ marginTop: 8, borderTop: '1px solid #eee', paddingTop: 8 }}>
                                    <h4>Chấm điểm</h4>
                                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                        <input type="number" min={0} max={assignment.DiemToiDa || assignment.diemtoida || 10} value={gradeInput} onChange={e => setGradeInput(e.target.value)} style={{ width: 120 }} />
                                        <button className="btn-primary" disabled={grading} onClick={async () => {
                                            try {
                                                setGrading(true);
                                                const manop = submission.MaNopBaiTap || submission.manopbaitap || submission.MaNop || submission.id;
                                                const body = { diemso: parseFloat(gradeInput) };
                                                if ((feedbackInput || '').trim()) body.feedback = feedbackInput.trim();
                                                await axios.put(`/submissions/${manop}/grade`, body);
                                                notifyExternal({ title: 'Thành công', message: 'Đã lưu điểm.', type: 'success' });
                                                await refreshStateFromServer();
                                            } catch (e) {
                                                console.error('Lỗi chấm điểm:', e);
                                                notifyExternal({ title: 'Lỗi', message: e.response?.data?.message || 'Không thể lưu điểm.', type: 'error' });
                                            } finally { setGrading(false); }
                                        }}>Lưu điểm</button>
                                    </div>
                                    <div style={{ marginTop: 8 }}>
                                        <textarea rows={3} value={feedbackInput} onChange={e => setFeedbackInput(e.target.value)} placeholder="Ghi chú cho học viên (tuỳ chọn)" style={{ width: '100%' }} />
                                    </div>
                                </div>
                            )}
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

                {/* If assignment allows retries and user already submitted, show 'Làm lại' button only when submissionsMade < SoLanDuocLam */}
                {false && (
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
                                {(() => {
                                    // compute correct answers map for display when reviewing
                                    const correctMap = {};
                                    try {
                                        Object.entries(quiz).forEach(([k, qq]) => {
                                            let ans = qq.dapan_dung || qq.dapan || qq.correctAnswer || qq.answer || null;
                                            if (ans !== undefined && ans !== null) {
                                                const s = String(ans).trim().toLowerCase();
                                                if (/^[a-e]$/.test(s)) correctMap[k] = s;
                                                else {
                                                    // try match by option text
                                                    ['a', 'b', 'c', 'd', 'e'].some(opt => {
                                                        const text = (qq[opt] || '').toString().trim().toLowerCase();
                                                        if (text && text === s) { correctMap[k] = opt; return true; }
                                                        return false;
                                                    });
                                                }
                                            }
                                        });
                                    } catch (e) { }

                                    return Object.entries(quiz).map(([key, q]) => (
                                        <div key={key} className="quiz-item" style={{ marginBottom: 12, padding: 10, borderRadius: 8, background: '#fff' }}>
                                            <div style={{ fontWeight: 600 }}>{q.hoi || q.question || key}</div>
                                            <div style={{ marginTop: 8 }}>
                                                {['a', 'b', 'c', 'd', 'e'].map(opt => {
                                                    if (!q[opt]) return null;
                                                    const userSel = selectedAnswers[key];
                                                    const correctOpt = correctMap[key] || null;
                                                    const isCorrect = correctOpt === opt;
                                                    const isUserWrong = !!submission && userSel === opt && !isCorrect;
                                                    const showIcon = !!submission && (isCorrect || isUserWrong);
                                                    return (
                                                        <label key={opt} style={{ display: 'block', marginBottom: 6, alignItems: 'center', display: 'flex', gap: 8 }}>
                                                            <input
                                                                type="radio"
                                                                name={key}
                                                                value={opt}
                                                                checked={selectedAnswers[key] === opt}
                                                                onChange={() => setSelectedAnswers(prev => ({ ...prev, [key]: opt }))}
                                                                style={{ marginRight: 8 }}
                                                                disabled={!!submission}
                                                            />
                                                            <span style={{ flex: 1 }}>{q[opt]}</span>
                                                            {showIcon && (
                                                                isCorrect ? (
                                                                    <span style={{ color: 'green', fontWeight: 700, marginLeft: 8 }}>✔</span>
                                                                ) : (
                                                                    <span style={{ color: 'red', fontWeight: 700, marginLeft: 8 }}>✖</span>
                                                                )
                                                            )}
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    ));
                                })()}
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
            {submission && (
                <div className="assignment-bottom-left-badge">Done</div>
            )}
            {/* Answers / discussion for this assignment (GiaiDapBaiTap) - styled like lesson comments */}
            {(isTeacher || submission) && (
                <div style={{ marginTop: 18 }} className="comments-section">
                    <h3>Thảo luận & Giải đáp ({answers.length})</h3>
                    {!isAuthenticated && (
                        <div className="error" style={{ marginTop: 10 }}>Vui lòng đăng nhập để gửi thảo luận.</div>
                    )}
                    {isAuthenticated && (
                        <div className="comment-form">
                            <div className="comment-avatar"><div style={{ width: 56, height: 56 }} /></div>
                            <div className="comment-input-wrapper">
                                <textarea rows={3} placeholder="Viết bình luận..." value={answerText} onChange={e => setAnswerText(e.target.value)} />
                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                                    <button className="btn-send-comment" onClick={async () => {
                                        const text = (answerText || '').trim();
                                        if (!text) return;
                                        try {
                                            setPostingAnswer(prev => ({ ...prev, root: true }));
                                            const created = await postAssignmentAnswer(assignment.MaBaiTap || assignment.mabaitap || mabaitap, text, null);
                                            const norm = normalizeAnswer(created);
                                            setAnswers(prev => [norm, ...(prev || [])]);
                                            setAnswerText('');
                                        } catch (e) {
                                            console.error('Gửi giải đáp lỗi', e);
                                        } finally {
                                            setPostingAnswer(prev => ({ ...prev, root: false }));
                                        }
                                    }}>{postingAnswer.root ? 'Đang gửi...' : 'Gửi'}</button>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="comments-list">
                        {answers.map(a => renderAnswer(normalizeAnswer(a), 0))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default AssignmentDetail;
