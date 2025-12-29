import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { FaArrowLeft, FaPlay, FaUser, FaPaperPlane, FaChevronDown, FaChevronUp } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import { fetchLessonDetail, fetchLessonComments, postLessonComment, fetchAssignmentsByLesson, deleteLessonComment } from '../../services/lessonService';
import { fetchMySubmissions } from '../../services/assignmentService';
import '../../styles/LessonView.css';

const LessonView = () => {
    const { makhoahoc, mabaihoc } = useParams();
    const navigate = useNavigate();
    const [lesson, setLesson] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [comment, setComment] = useState('');
    const [comments, setComments] = useState([]);
    const [assignments, setAssignments] = useState([]);
    const [mySubmittedMap, setMySubmittedMap] = useState({});
    const [showAssignments, setShowAssignments] = useState(true);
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
    const [commentError, setCommentError] = useState(null);
    const [replyOpen, setReplyOpen] = useState({});
    const [replyText, setReplyText] = useState({});
    const [replying, setReplying] = useState({});
    const [deleteConfirm, setDeleteConfirm] = useState({ open: false, id: null });
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const isAuthenticated = !!token;

    useEffect(() => {
        const load = async () => {
            try {
                setLoading(true);
                console.log('Loading lesson:', mabaihoc);
                const data = await fetchLessonDetail(mabaihoc);
                console.log('Lesson data:', data);
                setLesson(data);
            } catch (e) {
                console.error('Error loading lesson:', e);
                setError('Không tải được bài học: ' + e.message);
            } finally {
                setLoading(false);
            }
        };
        if (mabaihoc) {
            load();
        }
    }, [mabaihoc]);

    const normalizeComment = (item) => {
        if (!item) return item;
        const id = item.MaBinhLuan || item.mabinhluan || item.id;
        const user = item.NguoiDung || item.user || {};
        return {
            MaBinhLuan: String(id),
            MaBaiHoc: item.MaBaiHoc || item.mabaihoc,
            manguoidung: item.manguoidung,
            NoiDung: item.NoiDung || item.noidung,
            NgayTao: item.NgayTao || item.ngaytao,
            MaBinhLuanCha: item.MaBinhLuanCha || item.mabinhluan_cha || null,
            NguoiDung: {
                manguoidung: user.manguoidung,
                hoten: user.hoten,
                avatar: user.avatar
            },
            Replies: Array.isArray(item.Replies) ? item.Replies.map(r => normalizeComment(r)) : []
        };
    };

    useEffect(() => {
        const loadComments = async () => {
            try {
                setCommentError(null);
                const data = await fetchLessonComments(mabaihoc);
                const arr = Array.isArray(data) ? data.map(d => normalizeComment(d)) : [];
                setComments(arr);
            } catch (e) {
                console.error('Lỗi khi tải bình luận:', e);
                setCommentError('Không tải được bình luận.');
            }
        };
        if (mabaihoc) loadComments();
    }, [mabaihoc]);

    useEffect(() => {
        const loadAssignments = async () => {
            try {
                const arr = await fetchAssignmentsByLesson(mabaihoc);
                console.log('Assignments for lesson', mabaihoc, arr);
                const list = Array.isArray(arr) ? arr : [];
                setAssignments(list);
                // If authenticated, fetch current user's submissions to mark done
                if (isAuthenticated) {
                    try {
                        const mySubs = await fetchMySubmissions();
                        const map = {};
                        if (Array.isArray(mySubs)) {
                            mySubs.forEach(s => {
                                const key = s.MaBaiTap || s.mabaitap;
                                if (key) map[String(key)] = s;
                            });
                        }
                        {/* Delete confirmation modal for comments */ }
                        {
                            deleteConfirm.open && (
                                <div className="session-modal-backdrop">
                                    <div className="session-modal">
                                        <h4>Xác nhận xóa</h4>
                                        <p>Bạn có chắc muốn xóa bình luận này? Hành động không thể hoàn tác.</p>
                                        <div className="session-modal-actions">
                                            <button className="session-modal-btn" onClick={() => setDeleteConfirm({ open: false, id: null })}>Hủy</button>
                                            <button className="session-modal-btn primary" onClick={async () => {
                                                const targetId = deleteConfirm.id;
                                                try {
                                                    await deleteLessonComment(mabaihoc, targetId);
                                                    const removeFromTree = (nodes, targetId) => {
                                                        return nodes.filter(n => {
                                                            const nid = String(n.MaBinhLuan || n.mabinhluan || n.id);
                                                            if (nid === String(targetId)) return false;
                                                            if (n.Replies && n.Replies.length) n.Replies = removeFromTree(n.Replies, targetId);
                                                            return true;
                                                        });
                                                    };
                                                    setComments(prev => removeFromTree(prev || [], targetId));
                                                } catch (e) {
                                                    console.error('Xóa bình luận thất bại', e);
                                                    alert('Xóa bình luận thất bại.');
                                                } finally {
                                                    setDeleteConfirm({ open: false, id: null });
                                                }
                                            }}>Xóa</button>
                                        </div>
                                    </div>
                                </div>
                            )
                        }
                        setMySubmittedMap(map);
                    } catch (e) {
                        console.warn('Không thể tải nộp bài của user', e);
                    }
                }
            } catch (e) {
                console.error('Lỗi khi tải bài tập:', e);
            }
        };
        if (mabaihoc) loadAssignments();
    }, [mabaihoc]);

    if (loading) return <div className="lesson-view-container">Đang tải...</div>;
    if (error) return <div className="lesson-view-container error">{error}</div>;
    if (!lesson) return <div className="lesson-view-container error">Không tìm thấy bài học</div>;

    const videoUrl = lesson.duongdanvideo || lesson.DuongDanVideo;
    const title = lesson.tenbaihoc || lesson.TenBaiHoc;
    const desc = lesson.mota || lesson.MoTa;
    const duration = lesson.thoiluong || lesson.ThoiLuong;

    // Xử lý URL video: nếu là đường dẫn tương đối, thêm baseURL backend
    const getVideoSource = (url) => {
        if (!url) return null;
        // Nếu URL bắt đầu bằng http/https, dùng trực tiếp
        if (url.startsWith('http://') || url.startsWith('https://')) {
            return url;
        }
        // Nếu là đường dẫn tương đối, thêm backend URL
        return `http://localhost:5000${url}`;
    };

    const videoSource = getVideoSource(videoUrl);
    console.log('Video URL:', videoUrl, '→ Source:', videoSource);

    // Insert reply into nested tree (mutates tree passed)
    const insertReplyToTree = (nodes, parentId, created) => {
        // Prefer server-provided original root id (MaGiaiDapGoc / MaBinhLuanCha equivalents)
        const resolvedRoot = String(created?.MaBinhLuanCha || created?.MaGiaiDapGoc || created?.mabinhluan_cha || created?.magiaidapgoc || '');

        const tryInsert = (target) => {
            if (!target) return false;
            for (let node of nodes) {
                const id = String(node.MaBinhLuan || node.mabinhluan || node.id);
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

        // 1) try original root id from server
        if (resolvedRoot && tryInsert(resolvedRoot)) return true;
        // 2) try the immediate parentId used when posting
        if (parentId && tryInsert(String(parentId))) return true;

        try { console.debug('LessonView.insertReplyToTree: could not find target', { resolvedRoot, parentId }); } catch (e) { }
        return false;
    };

    const renderComment = (c, depth = 0) => {
        const id = c.MaBinhLuan || c.mabinhluan;
        const isReplyOpen = !!replyOpen[id];
        return (
            <div key={id} className={depth > 0 ? 'comment-reply' : 'comment-item'}>
                <div className="comment-avatar">
                    {c?.NguoiDung?.avatar ? <img src={c.NguoiDung.avatar} alt={c.NguoiDung.hoten || 'avatar'} /> : <FaUser />}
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
                                    reply
                                </button>
                                {/* Show delete if user is owner or teacher */}
                                {((user && (String(user.id) === String(c.manguoidung))) || isTeacher) && (
                                    <button
                                        className="btn-reply"
                                        onClick={() => setDeleteConfirm({ open: true, id })}
                                    >
                                        Delete
                                    </button>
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
                                    disabled={replying[id]}
                                    onClick={async () => {
                                        const parentId = id;
                                        const text = (replyText[parentId] || '').trim();
                                        if (!text) return;
                                        try {
                                            setReplying(prev => ({ ...prev, [parentId]: true }));
                                            const created = await postLessonComment(mabaihoc, text, parentId);
                                            const norm = normalizeComment(created);
                                            setComments(prev => {
                                                const copy = JSON.parse(JSON.stringify(prev || []));
                                                // try to insert into tree; if not found, push as top-level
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
                                            setReplying(prev => ({ ...prev, [parentId]: false }));
                                        }
                                    }}
                                >
                                    Gửi
                                </button>
                                <button className="btn-secondary" onClick={() => setReplyOpen(prev => ({ ...prev, [id]: false }))}>Hủy</button>
                            </div>
                        </div>
                    )}

                    {/* Nested replies */}
                    {Array.isArray(c.Replies) && c.Replies.length > 0 && (
                        <div className="replies-list">
                            {c.Replies.map(r => renderComment(r, depth + 1))}
                        </div>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="lesson-view-container">
            <button className="btn-back" onClick={() => { if (window.history.length > 1) navigate(-1); else navigate(`/courses/${makhoahoc}`); }}>
                <FaArrowLeft /> Back
            </button>

            <div className="lesson-content">
                <div className="video-section">
                    <div className="video-wrapper">
                        {videoSource ? (
                            <video
                                className="video-player"
                                controls
                            >
                                <source src={videoSource} type="video/mp4" />
                                Trình duyệt của bạn không hỗ trợ video HTML5
                            </video>
                        ) : (
                            <div className="no-video">
                                <FaPlay size={48} />
                                <p>Bài học này chưa có video</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="lesson-info">
                    <h1>Description</h1>
                    <div className="lesson-meta">
                        <span>⏱️ Time period: {duration || 15} minutes</span>
                    </div>
                    <div className="lesson-description">
                        <h3>Description</h3>
                        <p>{desc || 'No description available'}</p>
                    </div>
                </div>

                {/* Assignments placed below the lesson content, spanning full width */}
                <div className="assignments-section">
                    <div className="assignments-header">
                        <button
                            className="btn-toggle"
                            onClick={() => setShowAssignments(prev => !prev)}
                            aria-expanded={showAssignments}
                            aria-label={showAssignments ? 'Ẩn bài tập' : 'Hiện bài tập'}
                        >
                            {showAssignments ? <FaChevronUp /> : <FaChevronDown />}
                        </button>
                        <h3>Assignments ({assignments.length})</h3>
                        <div className="assignments-header-actions">
                            {isTeacher && (
                                <button className="btn-secondary" onClick={() => navigate(`/teacher/courses/${makhoahoc}/lessons/${mabaihoc}/assignments`)}>
                                    Manage assignments
                                </button>
                            )}
                        </div>
                    </div>

                    {showAssignments ? (
                        assignments && assignments.length > 0 ? (
                            <ul>
                                {assignments.map(a => (
                                    <li key={a.MaBaiTap || a.mabaitap}>
                                        <div className="assignment-meta">
                                            <strong>{a.TenBaiTap || a.tenbaitap}</strong>
                                            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                                <span>{a.LoaiBaiTap || a.loaibaitap} • Maximum score: {a.DiemToiDa || a.diemtoida}</span>
                                                {(!isTeacher && mySubmittedMap && mySubmittedMap[String(a.MaBaiTap || a.mabaitap)]) && (
                                                    <span style={{ color: '#fff', background: '#28a745', padding: '2px 8px', borderRadius: 12, fontSize: 12 }}>Done</span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="assignment-actions">
                                            {isTeacher ? (
                                                <Link to={`/assignments/${a.MaBaiTap || a.mabaitap}`} className="btn-primary">See assignments</Link>
                                            ) : (
                                                (mySubmittedMap && mySubmittedMap[String(a.MaBaiTap || a.mabaitap)]) ? (
                                                    <Link to={`/assignments/${a.MaBaiTap || a.mabaitap}?view=readonly`} className="btn-primary">View (Submitted)</Link>
                                                ) : (
                                                    <Link to={`/assignments/${a.MaBaiTap || a.mabaitap}?start=1`} className="btn-primary">Start assignment</Link>
                                                )
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p style={{ color: '#555', margin: 0 }}>Hiện chưa có bài tập cho bài học này.</p>
                        )
                    ) : (
                        <p style={{ color: '#555', margin: 0, marginTop: 8 }}>Bài tập đã được ẩn. Nhấn nút để hiển thị.</p>
                    )}
                </div>

                {/* Comments placed below spanning both columns */}
                <div className="comments-section">
                    <h3>Comments ({comments.length})</h3>
                    {commentError && <div className="error" style={{ marginTop: 10 }}>{commentError}</div>}
                    {!isAuthenticated && (
                        <div className="error" style={{ marginTop: 10 }}>
                            Please log in to post comments.
                        </div>
                    )}

                    <div className="comment-form">
                        <div className="comment-avatar">
                            <FaUser />
                        </div>
                        <div className="comment-input-wrapper">
                            <textarea
                                placeholder="Viết bình luận của bạn..."
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                                rows="3"
                            />
                            <button
                                className="btn-send-comment"
                                disabled={!isAuthenticated}
                                onClick={async () => {
                                    try {
                                        if (!comment.trim()) return;
                                        if (!isAuthenticated) {
                                            setCommentError('Bạn cần đăng nhập để bình luận.');
                                            return;
                                        }
                                        const created = await postLessonComment(mabaihoc, comment.trim());
                                        const norm = normalizeComment(created);
                                        setComments([norm, ...(comments || [])]);
                                        setComment('');
                                        setCommentError(null);
                                    } catch (e) {
                                        console.error('Gửi bình luận lỗi:', e);
                                        if (e?.response?.status === 401) {
                                            setCommentError('Phiên đăng nhập hết hạn. Đang chuyển tới trang đăng nhập...');
                                            setTimeout(() => navigate('/login'), 800);
                                        } else {
                                            setCommentError('Gửi bình luận thất bại. Vui lòng thử lại.');
                                        }
                                    }
                                }}
                            >
                                <FaPaperPlane /> send
                            </button>
                        </div>
                    </div>

                    <div className="comments-list">
                        {comments.map(c => renderComment(c, 0))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LessonView;
