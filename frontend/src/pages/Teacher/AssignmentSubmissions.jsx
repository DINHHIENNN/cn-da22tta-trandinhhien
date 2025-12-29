import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from '../../services/axios';
import { notifyExternal } from '../../context/AuthContext';
import { FaArrowLeft } from 'react-icons/fa';
import '../../styles/LessonAssignments.css';

const AssignmentSubmissions = () => {
    const { makhoahoc, mabaihoc, mabaitap } = useParams();
    const navigate = useNavigate();
    const [submissions, setSubmissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState(null);
    const [grading, setGrading] = useState(false);
    const [scoreInput, setScoreInput] = useState('');
    const [feedbackInput, setFeedbackInput] = useState('');

    // Resolve backend-origin for uploaded media paths
    const backendOrigin = (axios.defaults && axios.defaults.baseURL) ? axios.defaults.baseURL.replace(/\/api\/?$/, '') : '';
    const resolveUrl = (p) => {
        if (!p) return p;
        try {
            if (p.startsWith('http://') || p.startsWith('https://')) return p;
            if (p.startsWith('/')) return `${backendOrigin}${p}`;
            return p;
        } catch (e) { return p; }
    };

    const formatDateTime = (v) => {
        if (!v) return '';
        try {
            const d = new Date(v);
            if (isNaN(d)) return '';
            return new Intl.DateTimeFormat('vi-VN', {
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit'
            }).format(d);
        } catch (e) { return String(v); }
    };

    // Render detail by preferring assignment's quiz definition (joined via selected.BaiTap)
    const renderDetailFromAssignment = (sel) => {
        if (!sel) return null;
        const baiTapQuizRaw = sel.BaiTap?.ChonDapAn || sel.BaiTap?.chondapan || sel.BaiTap?.chon_dap_an || sel.BaiTap?.chondapan;
        const studentPayloadRaw = sel.DapAnTracNghiem || sel.dapantracnghiem;

        // If assignment definition exists, use it as source of truth for questions/options/correct answer
        if (baiTapQuizRaw) {
            let quizDef = baiTapQuizRaw;
            if (typeof baiTapQuizRaw === 'string') {
                try { quizDef = JSON.parse(baiTapQuizRaw); } catch (e) { quizDef = baiTapQuizRaw; }
            }
            return (
                <>
                    {renderQuiz(quizDef, studentPayloadRaw, false)}
                </>
            );
        }

        // Otherwise try to build from student's payload (if it contains full question objects)
        const { quizObj, studentMap } = buildQuizFromPayload(null, studentPayloadRaw) || { quizObj: null, studentMap: {} };
        if (quizObj) return <>{renderQuiz(quizObj, studentMap, false)}</>;

        // Fallback: show student's answers list
        if (studentPayloadRaw) {
            let parsed = studentPayloadRaw;
            if (typeof studentPayloadRaw === 'string') {
                try { parsed = JSON.parse(studentPayloadRaw); } catch (e) { parsed = studentPayloadRaw; }
            }
            if (parsed && typeof parsed === 'object') {
                return (
                    <div>
                        {Object.entries(parsed).map(([k, v]) => (
                            <div key={k} style={{ marginBottom: 6 }}><strong>{k}:</strong> {String(v)}</div>
                        ))}
                    </div>
                );
            }
            return <div>{String(studentPayloadRaw)}</div>;
        }

        return <div>Không có dữ liệu trắc nghiệm.</div>;
    };

    // Render quiz questions with student's selected answers and correctness markers
    const renderQuiz = (quizRaw, selectedRaw, compact = false) => {
        if (!quizRaw) return <div>Không có câu hỏi.</div>;
        let quiz = quizRaw;
        if (typeof quizRaw === 'string') {
            try { quiz = JSON.parse(quizRaw); } catch (e) { quiz = null; }
        }
        if (!quiz || typeof quiz !== 'object') return <div>Không có câu hỏi.</div>;

        let selected = selectedRaw;
        if (typeof selectedRaw === 'string') {
            try { selected = JSON.parse(selectedRaw); } catch (e) { selected = {}; }
        }
        if (!selected || typeof selected !== 'object') selected = {};

        // detect if any selection exists
        const anySelected = Object.values(selected).some(v => v !== undefined && v !== null && String(v).trim() !== '');

        return (
            <div className="quiz-list">
                {!anySelected && selectedRaw ? (
                    <div style={{ marginBottom: 8, color: '#475569' }}><strong>Đáp án học viên (raw):</strong> {typeof selectedRaw === 'string' ? selectedRaw : JSON.stringify(selectedRaw)}</div>
                ) : null}
                {Object.entries(quiz).map(([qid, q]) => {
                    // normalize options and correct answer
                    const opts = {
                        a: (q.a || q.optionA || q.optA || '').toString(),
                        b: (q.b || q.optionB || q.optB || '').toString(),
                        c: (q.c || q.optionC || q.optC || '').toString(),
                        d: (q.d || q.optionD || q.optD || '').toString(),
                        e: (q.e || q.optionE || q.optE || '').toString(),
                    };
                    let correct = q.dapan_dung || q.dapan || q.correctAnswer || q.answer || null;
                    if (correct !== undefined && correct !== null) correct = String(correct).trim().toLowerCase();

                    const studentSel = (() => {
                        const v = selected[qid] || selected[`cau${qid.replace(/[^0-9]/g, '')}`] || selected[qid.toLowerCase()];
                        if (!v) return null;
                        const s = String(v).trim().toLowerCase();
                        if (/^[a-e]$/.test(s)) return s;
                        // try match by option text
                        const tmp = Object.entries(opts).find(([k, text]) => text && text.toString().trim().toLowerCase() === s);
                        return tmp ? tmp[0] : null;
                    })();

                    if (compact) {
                        const correctLabel = correct ? String(correct).toUpperCase() : '-';
                        const selLabel = studentSel ? String(studentSel).toUpperCase() : '-';
                        const ok = studentSel && correct && String(studentSel) === String(correct);
                        return (
                            <div key={qid} style={{ marginBottom: 6, padding: 6, borderRadius: 6, background: '#fff', border: '1px solid #eef2f7', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div style={{ fontWeight: 600 }}>{q.hoi || q.question || `Câu ${qid}`}</div>
                                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                    <div style={{ color: ok ? '#16a34a' : '#dc2626', fontWeight: 700 }}>{selLabel}</div>
                                    <div style={{ color: '#64748b' }}>/</div>
                                    <div style={{ color: '#16a34a', fontWeight: 700 }}>{correctLabel}</div>
                                </div>
                            </div>
                        );
                    }

                    return (
                        <div key={qid} style={{ marginBottom: 10, padding: 10, borderRadius: 8, background: '#fff', border: '1px solid #eef2f7' }}>
                            <div style={{ fontWeight: 700, marginBottom: 6 }}>{q.hoi || q.question || `Câu ${qid}`}</div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 6 }}>
                                {Object.entries(opts).map(([letter, text]) => {
                                    if (!text) return null;
                                    const isCorrect = correct && String(letter) === String(correct);
                                    const isSelected = studentSel && String(letter) === String(studentSel);
                                    const marker = isCorrect ? '✓' : (isSelected ? '✗' : '');
                                    const color = isCorrect ? '#16a34a' : (isSelected ? '#dc2626' : '#475569');
                                    return (
                                        <div key={letter} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                            <div style={{ width: 22, height: 22, borderRadius: 6, background: isSelected ? '#eef2ff' : '#f7f7fb', display: 'flex', alignItems: 'center', justifyContent: 'center', color: color, fontWeight: 700 }}>{letter.toUpperCase()}</div>
                                            <div style={{ flex: 1 }}>{text}</div>
                                            <div style={{ width: 20, textAlign: 'center', color }}>{marker}</div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>
        );
    };

    const hasValue = (v) => {
        if (v === undefined || v === null) return false;
        if (typeof v === 'string') {
            const s = v.trim();
            if (!s) return false;
            if (s === '-' || s === '{}' || s.toLowerCase() === 'null') return false;
            return true;
        }
        if (typeof v === 'object') return Object.keys(v).length > 0;
        return true;
    };

    // Build a quiz object and student selection map from possible payloads.
    const buildQuizFromPayload = (baiTapQuizRaw, studentPayloadRaw) => {
        const parseMaybe = (x) => {
            if (!x) return null;
            if (typeof x === 'string') {
                try { return JSON.parse(x); } catch (e) { return x; }
            }
            return x;
        };
        const baiTapQuiz = parseMaybe(baiTapQuizRaw);
        const studentPayload = parseMaybe(studentPayloadRaw);

        // If student payload itself contains full questions, use it as quiz source
        const tryBuildFromStudent = (parsed) => {
            if (!parsed) return null;
            // array of question objects
            if (Array.isArray(parsed) && parsed.length && typeof parsed[0] === 'object') {
                const q = {};
                const s = {};
                parsed.forEach((item, idx) => {
                    const k = item.id || item.qid || `cau${idx + 1}`;
                    q[k] = {
                        hoi: item.hoi || item.question || item.q || item.title || '',
                        a: item.a || item.optionA || item.optA || '',
                        b: item.b || item.optionB || item.optB || '',
                        c: item.c || item.optionC || item.optC || '',
                        d: item.d || item.optionD || item.optD || '',
                        e: item.e || item.optionE || item.optE || '',
                        dapan_dung: item.dapan_dung || item.dapan || item.correctAnswer || item.answer || null,
                    };
                    const stud = item.studentAnswer || item.dapAnHocVien || item.chon || item.chon_dap_an || item.selected || item.answer_student || item.answer || null;
                    if (stud !== undefined && stud !== null) s[k] = stud;
                });
                return { quizObj: q, studentMap: s };
            }

            // object with question-like values
            if (typeof parsed === 'object') {
                const values = Object.values(parsed);
                const looks = values.some(v => v && typeof v === 'object' && (v.question || v.hoi || v.a || v.optionA));
                if (looks) {
                    const q = {};
                    const s = {};
                    Object.entries(parsed).forEach(([k, v]) => {
                        if (!v || typeof v !== 'object') return;
                        q[k] = {
                            hoi: v.hoi || v.question || v.q || '',
                            a: v.a || v.optionA || v.optA || '',
                            b: v.b || v.optionB || v.optB || '',
                            c: v.c || v.optionC || v.optC || '',
                            d: v.d || v.optionD || v.optD || '',
                            e: v.e || v.optionE || v.optE || '',
                            dapan_dung: v.dapan_dung || v.dapan || v.correctAnswer || v.answer || null,
                        };
                        const stud = v.studentAnswer || v.dapAnHocVien || v.chon || v.chon_dap_an || v.selected || v.answer_student || null;
                        if (stud !== undefined && stud !== null) s[k] = stud;
                    });
                    return { quizObj: q, studentMap: s };
                }
            }
            return null;
        };

        const fromStudent = tryBuildFromStudent(studentPayload);
        if (fromStudent) return fromStudent;

        // If student payload has nested questions/quiz arrays
        if (studentPayload && (studentPayload.questions || studentPayload.quiz) && Array.isArray(studentPayload.questions || studentPayload.quiz)) {
            return tryBuildFromStudent(studentPayload.questions || studentPayload.quiz);
        }

        // Fallback: try to build from baiTapQuiz (original assignment definition)
        if (baiTapQuiz && (Array.isArray(baiTapQuiz) || typeof baiTapQuiz === 'object')) {
            const parsed = baiTapQuiz;
            // normalize to object form if array
            const q = {};
            const s = {};
            if (Array.isArray(parsed)) {
                parsed.forEach((item, idx) => {
                    const k = item.id || item.qid || `cau${idx + 1}`;
                    q[k] = {
                        hoi: item.hoi || item.question || item.q || item.title || '',
                        a: item.a || item.optionA || item.optA || '',
                        b: item.b || item.optionB || item.optB || '',
                        c: item.c || item.optionC || item.optC || '',
                        d: item.d || item.optionD || item.optD || '',
                        e: item.e || item.optionE || item.optE || '',
                        dapan_dung: item.dapan_dung || item.dapan || item.correctAnswer || item.answer || null,
                    };
                });
                // student's selections remain as studentPayload (letters map)
                if (studentPayload && typeof studentPayload === 'object') Object.assign(s, studentPayload);
                return { quizObj: q, studentMap: s };
            }
            // object form
            Object.entries(parsed).forEach(([k, v]) => {
                q[k] = {
                    hoi: v.hoi || v.question || v.q || '',
                    a: v.a || v.optionA || v.optA || '',
                    b: v.b || v.optionB || v.optB || '',
                    c: v.c || v.optionC || v.optC || '',
                    d: v.d || v.optionD || v.optD || '',
                    e: v.e || v.optionE || v.optE || '',
                    dapan_dung: v.dapan_dung || v.dapan || v.correctAnswer || v.answer || null,
                };
            });
            if (studentPayload && typeof studentPayload === 'object') Object.assign(s, studentPayload);
            return { quizObj: q, studentMap: s };
        }

        return { quizObj: null, studentMap: {} };
    };

    useEffect(() => {
        const load = async () => {
            try {
                setLoading(true);
                const res = await axios.get(`/submissions/assignment/${mabaitap}`);
                setSubmissions(Array.isArray(res.data) ? res.data : []);
            } catch (err) {
                console.error('Không tải được danh sách nộp:', err);
                notifyExternal({ title: 'Lỗi', message: 'Không tải được danh sách nộp.', type: 'error' });
            } finally { setLoading(false); }
        };
        if (mabaitap) load();
    }, [mabaitap]);

    const inferAssignmentType = () => {
        const sample = submissions && submissions.length ? submissions[0] : null;
        const a = sample?.BaiTap || sample?.BaiTap || null;
        const at = (a?.LoaiBaiTap || a?.loaibaitap || '').toString().toLowerCase();
        return at;
    };

    const openSubmission = (s) => {
        setSelected(s);
        try { console.log('DEBUG openSubmission selected:', s, 'BaiTap:', s?.BaiTap); } catch (e) { }
        setScoreInput(s.DiemSo !== null && s.DiemSo !== undefined ? String(s.DiemSo) : '');
        setFeedbackInput(s.NhanXet || s.nhanxet || '');
    };

    const handleGrade = async () => {
        if (!selected) return;
        const manop = selected.MaNopBaiTap || selected.manopbaitap || selected.MaNop || selected.id;
        if (!manop) return notifyExternal({ title: 'Lỗi', message: 'Không xác định mã nộp bài.', type: 'error' });
        const val = parseFloat(scoreInput);
        if (isNaN(val)) return notifyExternal({ title: 'Lỗi', message: 'Điểm không hợp lệ.', type: 'error' });
        try {
            setGrading(true);
            const res = await axios.put(`/submissions/${manop}/grade`, { diemso: val, feedback: feedbackInput });
            notifyExternal({ title: 'Thành công', message: 'Đã lưu điểm.', type: 'success' });
            // update local list
            setSubmissions(prev => prev.map(p => ((p.MaNopBaiTap || p.manopbaitap) === manop ? { ...p, DiemSo: val, NhanXet: feedbackInput } : p)));
            setSelected(prev => prev ? { ...prev, DiemSo: val, NhanXet: feedbackInput } : prev);
        } catch (err) {
            console.error('Lỗi chấm điểm:', err);
            notifyExternal({ title: 'Lỗi', message: err.response?.data?.message || 'Không thể lưu điểm.', type: 'error' });
        } finally { setGrading(false); }
    };

    return (
        <div className="manage-container">
            <div className="manage-header">
                <div>
                    <button className="btn-back" onClick={() => { if (window.history.length > 1) navigate(-1); else navigate(`/teacher/courses/${makhoahoc}/lessons/${mabaihoc}/assignments`); }}><FaArrowLeft />Quay lại</button>
                    <h1>Danh sách nộp bài</h1>
                    <div className="manage-subtitle">Quản lý và chấm điểm các bài nộp cho bài tập này</div>
                </div>
            </div>
            {loading ? <div>Đang tải...</div> : (
                <div style={{ display: 'flex', gap: 16 }}>
                    <div style={{ flex: 1 }}>
                        {submissions.length === 0 ? <div>Chưa có nộp bài.</div> : (
                            <div className="courses-table">
                                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                    <thead>
                                        <tr>
                                            <th>Người nộp</th>
                                            <th>Thời gian</th>
                                            <th>Điểm</th>
                                            {(() => {
                                                const t = inferAssignmentType();
                                                if (t.includes('quiz') || t.includes('listen')) return <th>Câu hỏi / Đáp án</th>;
                                                if (t.includes('speak')) return <th>File âm thanh</th>;
                                                if (t.includes('write') || t.includes('writing') || t.includes('essay')) return <th>Đáp án văn bản</th>;
                                                return null;
                                            })()}
                                            <th></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {submissions.map(s => (
                                            <tr key={s.MaNopBaiTap || s.manopbaitap} style={{ cursor: 'pointer', background: (selected && (selected.MaNopBaiTap || selected.manopbaitap) === (s.MaNopBaiTap || s.manopbaitap)) ? '#f5f5f5' : 'transparent' }} onClick={() => openSubmission(s)}>
                                                <td>{s.NguoiNop?.hoten || s.NguoiNop?.ten || s.manguoidung}</td>
                                                <td>{formatDateTime(s.ThoiGianNop || s.thoigiannop || s.createdAt)}</td>
                                                <td>{s.DiemSo !== null && s.DiemSo !== undefined ? s.DiemSo : 'Chưa chấm'}</td>
                                                {(() => {
                                                    const t = inferAssignmentType();
                                                    if (t.includes('quiz')) {
                                                        return (
                                                            <td>
                                                                {renderQuiz(s.BaiTap?.ChonDapAn || s.BaiTap?.chondapan || s.BaiTap?.chon_dap_an || s.BaiTap?.chondapan, s.DapAnTracNghiem || s.dapantracnghiem, true)}
                                                            </td>
                                                        );
                                                    }
                                                    if (t.includes('listen')) {
                                                        return (
                                                            <td>
                                                                {s.DapAnFileAudio ? (<audio controls style={{ width: '100%', marginBottom: 6 }} src={resolveUrl(s.DapAnFileAudio)} />) : null}
                                                                {renderQuiz(s.BaiTap?.ChonDapAn || s.BaiTap?.chondapan || s.BaiTap?.chon_dap_an || s.BaiTap?.chondapan, s.DapAnTracNghiem || s.dapantracnghiem, true)}
                                                            </td>
                                                        );
                                                    }
                                                    if (t.includes('speak')) return <td>{s.DapAnFileAudio ? (<audio controls style={{ maxWidth: 240 }} src={resolveUrl(s.DapAnFileAudio)} />) : '—'}</td>;
                                                    if (t.includes('write') || t.includes('writing') || t.includes('essay')) return <td>{s.DapAnBaiViet || s.dapanbaiviet || '—'}</td>;
                                                    return null;
                                                })()}
                                                <td><button className="btn-primary" onClick={(e) => { e.stopPropagation(); openSubmission(s); }}>Xem</button></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                    <div style={{ width: 420 }}>
                        {selected ? (
                            <div className="assignment-card">
                                <h3>Chi tiết nộp bài</h3>
                                <p><strong>Mã nộp:</strong> {selected.MaNopBaiTap || selected.manopbaitap}</p>
                                <p><strong>Người nộp:</strong> {selected.NguoiNop?.hoten || selected.manguoidung}</p>
                                <p><strong>Thời gian nộp:</strong> {formatDateTime(selected.ThoiGianNop || selected.thoigiannop || selected.createdAt)}</p>

                                {/* Conditional details depending on assignment type */}
                                {(() => {
                                    const at = (selected?.BaiTap?.LoaiBaiTap || selected?.BaiTap?.loaibaitap || '').toString().toLowerCase();
                                    if (at.includes('write') || at.includes('writing') || at.includes('essay')) {
                                        return (
                                            <>
                                                {hasValue(selected.DapAnBaiViet || selected.dapanbaiviet) && (
                                                    <p><strong>Đáp án văn bản:</strong> {selected.DapAnBaiViet || selected.dapanbaiviet}</p>
                                                )}
                                            </>
                                        );
                                    }
                                    if (at.includes('speak') || at.includes('nói') || at.includes('noi')) {
                                        return (
                                            <>
                                                {hasValue(selected.DapAnFileAudio) && (
                                                    <>
                                                        <p><strong>File âm thanh:</strong></p>
                                                        <audio controls style={{ width: '100%' }} src={resolveUrl(selected.DapAnFileAudio)}>
                                                            Your browser does not support the audio element.
                                                        </audio>
                                                    </>
                                                )}
                                            </>
                                        );
                                    }
                                    if (at.includes('listen') || at.includes('nghe') || at.includes('listening')) {
                                        return (
                                            <>
                                                <h4>Câu hỏi trắc nghiệm</h4>
                                                {renderDetailFromAssignment(selected)}
                                            </>
                                        );
                                    }
                                    if (at.includes('quiz')) {
                                        return renderDetailFromAssignment(selected);
                                    }
                                    // default: show available fields only
                                    return (
                                        <>
                                            {hasValue(selected.DapAnBaiViet || selected.dapanbaiviet) && (
                                                <p><strong>Đáp án văn bản:</strong> {selected.DapAnBaiViet || selected.dapanbaiviet}</p>
                                            )}
                                            {hasValue(selected.DapAnTracNghiem || selected.dapantracnghiem) && (
                                                (() => {
                                                    const quizRaw = selected.BaiTap?.ChonDapAn || selected.BaiTap?.chondapan || selected.BaiTap?.chon_dap_an || selected.BaiTap?.chondapan;
                                                    const selectedRaw = selected.DapAnTracNghiem || selected.dapantracnghiem;
                                                    // If quiz definition exists, render it with student's answers in compact mode
                                                    if (quizRaw) {
                                                        return (
                                                            <div>
                                                                <strong>Đáp án trắc nghiệm:</strong>
                                                                <div style={{ marginTop: 8 }}>{renderQuiz(quizRaw, selectedRaw, false)}</div>
                                                            </div>
                                                        );
                                                    }

                                                    // Fallback: try to parse student's raw answers and list them line-by-line
                                                    let parsed = selectedRaw;
                                                    if (typeof selectedRaw === 'string') {
                                                        try { parsed = JSON.parse(selectedRaw); } catch (e) { parsed = selectedRaw; }
                                                    }
                                                    if (parsed && typeof parsed === 'object') {
                                                        // Detect different shapes where student's submission might include full question objects
                                                        let quizObj = null;
                                                        let studentMap = {};
                                                        // Case 1: parsed is an array of question objects
                                                        if (Array.isArray(parsed) && parsed.length && typeof parsed[0] === 'object') {
                                                            quizObj = {};
                                                            parsed.forEach((v, idx) => {
                                                                const k = v.id || v.qid || `cau${idx + 1}`;
                                                                quizObj[k] = {
                                                                    hoi: v.hoi || v.question || v.q || v.title || '',
                                                                    a: v.a || v.optionA || v.optA || '',
                                                                    b: v.b || v.optionB || v.optB || '',
                                                                    c: v.c || v.optionC || v.optC || '',
                                                                    d: v.d || v.optionD || v.optD || '',
                                                                    e: v.e || v.optionE || v.optE || '',
                                                                    dapan_dung: v.dapan_dung || v.dapan || v.correctAnswer || v.answer || null,
                                                                };
                                                                const stud = v.studentAnswer || v.dapAnHocVien || v.chon || v.chon_dap_an || v.selected || v.answer_student || v.answer || null;
                                                                if (stud !== undefined && stud !== null) studentMap[k] = stud;
                                                            });
                                                        }
                                                        // Case 2: parsed has a `questions` or `quiz` array inside
                                                        else if (parsed.questions && Array.isArray(parsed.questions)) {
                                                            quizObj = {};
                                                            parsed.questions.forEach((v, idx) => {
                                                                const k = v.id || v.qid || `cau${idx + 1}`;
                                                                quizObj[k] = {
                                                                    hoi: v.hoi || v.question || v.q || v.title || '',
                                                                    a: v.a || v.optionA || v.optA || '',
                                                                    b: v.b || v.optionB || v.optB || '',
                                                                    c: v.c || v.optionC || v.optC || '',
                                                                    d: v.d || v.optionD || v.optD || '',
                                                                    e: v.e || v.optionE || v.optE || '',
                                                                    dapan_dung: v.dapan_dung || v.dapan || v.correctAnswer || v.answer || null,
                                                                };
                                                                const stud = v.studentAnswer || v.dapAnHocVien || v.chon || v.chon_dap_an || v.selected || v.answer_student || v.answer || null;
                                                                if (stud !== undefined && stud !== null) studentMap[k] = stud;
                                                            });
                                                        }
                                                        // Case 3: parsed is an object whose values are question-like objects
                                                        else {
                                                            const looksLikeQuiz = Object.values(parsed).some(v => v && typeof v === 'object' && (v.question || v.hoi || v.a || v.optionA));
                                                            if (looksLikeQuiz) {
                                                                quizObj = {};
                                                                studentMap = {};
                                                                Object.entries(parsed).forEach(([k, v]) => {
                                                                    if (!v || typeof v !== 'object') return;
                                                                    quizObj[k] = {
                                                                        hoi: v.hoi || v.question || v.q || '',
                                                                        a: v.a || v.optionA || v.optA || '',
                                                                        b: v.b || v.optionB || v.optB || '',
                                                                        c: v.c || v.optionC || v.optC || '',
                                                                        d: v.d || v.optionD || v.optD || '',
                                                                        e: v.e || v.optionE || v.optE || '',
                                                                        dapan_dung: v.dapan_dung || v.dapan || v.correctAnswer || v.answer || null,
                                                                    };
                                                                    const stud = v.studentAnswer || v.dapAnHocVien || v.chon || v.chon_dap_an || v.selected || v.answer_student || null;
                                                                    if (stud !== undefined && stud !== null) studentMap[k] = stud;
                                                                });
                                                            }
                                                        }

                                                        if (quizObj) {
                                                            return (
                                                                <div>
                                                                    <strong>Đáp án trắc nghiệm:</strong>
                                                                    <div style={{ marginTop: 8 }}>{renderQuiz(quizObj, Object.keys(studentMap).length ? studentMap : undefined, false)}</div>
                                                                </div>
                                                            );
                                                        }

                                                        // Otherwise render as simple list of student's short answers (keep previous behavior: show letters a-d)
                                                        return (
                                                            <div>
                                                                <strong>Đáp án trắc nghiệm:</strong>
                                                                <div style={{ marginTop: 8 }}>
                                                                    {Object.entries(parsed).map(([qid, val]) => {
                                                                        const sel = val === undefined || val === null ? '' : String(val).trim().toLowerCase();
                                                                        const letters = ['a', 'b', 'c', 'd', 'e'];
                                                                        return (
                                                                            <div key={qid} style={{ marginBottom: 10, padding: 8, borderRadius: 6, background: '#fff', border: '1px solid #eef2f7' }}>
                                                                                <div style={{ fontWeight: 700, marginBottom: 6 }}>{qid}</div>
                                                                                <div style={{ display: 'grid', gap: 6 }}>
                                                                                    {letters.map(letter => {
                                                                                        const isSelected = sel && String(letter) === String(sel);
                                                                                        return (
                                                                                            <div key={letter} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                                                                <div style={{ width: 22, height: 22, borderRadius: 6, background: isSelected ? '#eef2ff' : '#f7f7fb', display: 'flex', alignItems: 'center', justifyContent: 'center', color: isSelected ? '#0b5fff' : '#475569', fontWeight: 700 }}>{letter.toUpperCase()}</div>
                                                                                                <div style={{ flex: 1 }}>{isSelected ? (<span style={{ fontWeight: 700 }}>{String(val)}</span>) : (<span style={{ color: '#64748b' }}>-</span>)}</div>
                                                                                                {isSelected && <div style={{ color: '#0b5fff', fontWeight: 700 }}>✓</div>}
                                                                                            </div>
                                                                                        );
                                                                                    })}
                                                                                </div>
                                                                            </div>
                                                                        );
                                                                    })}
                                                                </div>
                                                            </div>
                                                        );
                                                    }

                                                    // Last resort: show raw value
                                                    return (<p><strong>Đáp án trắc nghiệm:</strong> {String(selectedRaw)}</p>);
                                                })()
                                            )}
                                            {hasValue(selected.DapAnFileAudio) && (
                                                <>
                                                    <p><strong>File âm thanh:</strong></p>
                                                    <audio controls style={{ width: '100%' }} src={resolveUrl(selected.DapAnFileAudio)}>
                                                        Your browser does not support the audio element.
                                                    </audio>
                                                </>
                                            )}
                                        </>
                                    );
                                })()}

                                <hr />
                                <h4>Chấm điểm</h4>
                                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                    <input type="number" min={0} value={scoreInput} onChange={e => setScoreInput(e.target.value)} style={{ width: 120 }} /> / <strong>{selected.BaiTap?.DiemToiDa || selected.BaiTap?.diemtoida || 10}</strong>
                                </div>
                                <div style={{ marginTop: 8 }}>
                                    <textarea rows={4} value={feedbackInput} onChange={e => setFeedbackInput(e.target.value)} style={{ width: '100%' }} placeholder="Ghi chú cho học viên (tuỳ chọn)" />
                                </div>
                                <div style={{ marginTop: 8, textAlign: 'right' }}>
                                    <button className="btn-primary" onClick={handleGrade} disabled={grading}>{grading ? 'Đang lưu...' : 'Lưu điểm'}</button>
                                </div>
                            </div>
                        ) : (
                            <div className="assignment-card">Chọn một nộp bài để xem chi tiết và chấm điểm.</div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default AssignmentSubmissions;
