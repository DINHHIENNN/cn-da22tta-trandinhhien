import React, { useEffect, useState } from 'react';
import axios from '../../services/axios';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import '../../styles/Notifications.css';

const Notifications = () => {
    const { user } = useAuth();
    const [items, setItems] = useState([]);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (!user?.id && !user?.manguoidung) return;
        const uid = user?.id || user?.manguoidung;
        fetchList(uid);
    }, [user]);

    const fetchList = async (uid) => {
        try {
            const res = await axios.get(`/notifications/user/${uid}`);
            setItems(res.data || []);
        } catch (e) {
            console.error('Cannot load notifications', e);
        }
    };

    const markRead = async (id) => {
        try {
            await axios.put(`/notifications/${id}/read`);
            setItems(prev => prev.map(x => x.MaThongBao === id || x.mathongbao === id ? { ...x, daxem: true } : x));
        } catch (e) { console.error(e); }
    };

    const navigate = useNavigate();

    const handleItemClick = async (it) => {
        const id = it.MaThongBao || it.mathongbao;
        const path = it.duongdan || it.DuongDan || null;
        try {
            if (!it.daxem) await axios.put(`/notifications/${id}/read`);
            setItems(prev => prev.map(x => (x.MaThongBao === id || x.mathongbao === id) ? { ...x, daxem: true } : x));
        } catch (e) { console.error('mark read on click failed', e); }
        setOpen(false);
        if (path) {
            try {
                // If path looks like an external URL, do a full redirect
                if (/^https?:\/\//i.test(path)) {
                    window.location.href = path;
                } else {
                    // Normalize known teacher lesson path that may miss the /assignments suffix
                    try {
                        let target = path;
                        const tTeacher = String(path).match(/^\/teacher\/courses\/([^\/]+)\/lessons\/([^\/]+)\/?$/i);
                        if (tTeacher) {
                            // Append /assignments to match frontend routes
                            target = `/teacher/courses/${tTeacher[1]}/lessons/${tTeacher[2]}/assignments`;
                            navigate(target);
                            return;
                        }

                        // If path is /lessons/:mabaihoc, resolve to /courses/:makhoahoc/lessons/:mabaihoc
                        const tLesson = String(path).match(/^\/lessons\/([^\/\?]+)/i);
                        if (tLesson) {
                            const lessonId = tLesson[1];
                            try {
                                const res = await axios.get(`/lessons/${lessonId}`);
                                const lesson = res.data;
                                const maKhoaHoc = lesson?.KhoaHoc?.MaKhoaHoc || lesson?.KhoaHoc?.makhoahoc || lesson?.MaKhoaHoc || lesson?.makhoahoc || null;
                                if (maKhoaHoc) {
                                    target = `/courses/${maKhoaHoc}/lessons/${lessonId}`;
                                    navigate(target);
                                    return;
                                }
                            } catch (e) {
                                // fallback to original path
                                console.warn('Failed to resolve lesson to course:', e);
                            }
                        }

                        // default navigate
                        navigate(target);
                    } catch (e) {
                        console.error('navigate failed, falling back to full redirect', e);
                        window.location.href = path;
                    }
                }
            } catch (e) {
                console.error('navigation fallback failed', e);
            }
        }
    };

    return (
        <div className="nl-notifications">
            <button className="nl-bell-button" onClick={() => setOpen(o => !o)} aria-label="Notifications">
                <span className="nl-bell-icon">
                    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 24c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V6c0-.83-.67-1.5-1.5-1.5S10.5 5.17 10.5 6v.68C7.63 7.36 6 9.92 6 13v5l-2 2v1h16v-1l-2-2z" /></svg>
                    {items.some(i => !i.daxem) && (<span className="nl-badge">{items.filter(i => !i.daxem).length}</span>)}
                </span>
            </button>

            {open && (
                <div className="nl-dropdown" role="menu">
                    <div className="nl-header">Thông báo</div>
                    {items.length === 0 ? (
                        <div className="nl-empty">Không có thông báo</div>
                    ) : (
                        items.map(it => (
                            <div key={it.MaThongBao || it.mathongbao} className={`nl-item ${it.daxem ? '' : 'nl-item-unread'}`}>
                                <div onClick={() => handleItemClick(it)} className="nl-item-content">
                                    <div className="nl-item-title">{it.noidung || it.NoiDung || ''}</div>
                                    <div className="nl-item-time">{new Date(it.ngaytao || it.NgayTao || it.ngaytao).toLocaleString()}</div>
                                </div>
                                <div className="nl-actions">
                                    {!it.daxem && <button onClick={(e) => { e.stopPropagation(); markRead(it.MaThongBao || it.mathongbao); }} className="nl-mark-read">Đã đọc</button>}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}
        </div>
    );
};

export default Notifications;
