import React, { useState, useEffect } from 'react';
import { useAuth, notifyExternal } from '../../context/AuthContext';
import { getMyProfile, updateMyProfile, deleteMyAccount, uploadAvatar } from '../../services/userService';
import '../../styles/Profile.css';
import { useNavigate } from 'react-router-dom';

const Profile = () => {
    const { user, logout, login } = useAuth();
    const navigate = useNavigate();

    const [form, setForm] = useState({ hoten: '', email: '', sodienthoai: '', avatar: '', gioi: '1', diachi: '' });
    const [details, setDetails] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(null);

    useEffect(() => {
        const load = async () => {
            try {
                const data = await getMyProfile();
                setDetails(data || {});
                setForm({ hoten: data.hoten || '', email: data.email || '', sodienthoai: data.sodienthoai || '', avatar: data.avatar || '', gioi: data.gioi !== undefined ? String(data.gioi) : '1', diachi: data.diachi || '' });
            } catch (err) {
                console.error(err);
                const msg = err.response?.data?.message || err.message || 'Lỗi khi tải hồ sơ';
                setLoadError(msg);
                notifyExternal({ title: 'Lỗi tải hồ sơ', message: msg, type: 'error' });
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const handleChange = (e) => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

    const handleFileChange = async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            notifyExternal({ title: 'Lỗi', message: 'Vui lòng chọn file ảnh.', type: 'error' });
            return;
        }
        // Client-side size guard (matches server limit)
        const max = 5 * 1024 * 1024; // 5MB
        if (file.size > max) {
            notifyExternal({ title: 'Lỗi', message: 'Kích thước ảnh vượt quá 5MB. Vui lòng chọn ảnh nhỏ hơn.', type: 'error' });
            return;
        }
        try {
            // Upload file as multipart/form-data and receive a public URL
            const res = await uploadAvatar(file);
            if (res && res.avatar) {
                setForm(prev => ({ ...prev, avatar: res.avatar }));
                // also update details preview
                setDetails(prev => ({ ...prev, avatar: res.avatar }));
                // Update auth context + localStorage so Navbar shows new avatar immediately
                try {
                    const token = localStorage.getItem('token');
                    const newUser = { ...user, avatar: res.avatar };
                    login(newUser, token);
                } catch (err) { /* ignore */ }
                notifyExternal({ title: 'Thành công', message: 'Ảnh avatar đã được tải lên.', type: 'success' });
            }
        } catch (err) {
            const msg = err?.response?.data?.message || err.message || 'Tải ảnh thất bại.';
            notifyExternal({ title: 'Lỗi', message: msg, type: 'error' });
            console.error('Upload avatar error', err);
        }
    };



    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await updateMyProfile(form);
            // If API returns updated user, refresh details so ngaycapnhat is shown
            const updated = res && res.user ? res.user : res;
            if (updated) {
                setDetails(prev => ({ ...prev, ...updated }));
                // update auth context and localStorage so Navbar reflects new name/avatar
                try {
                    const token = localStorage.getItem('token');
                    const newUser = { ...user, ...updated };
                    login(newUser, token);
                } catch (err) { /* ignore */ }
            }
            notifyExternal({ title: 'Thành công', message: 'Cập nhật hồ sơ thành công', type: 'success' });
        } catch (err) {
            notifyExternal({ title: 'Lỗi', message: 'Cập nhật thất bại', type: 'error' });
        }
    };

    const handleDelete = async () => {
        if (!window.confirm('Bạn có chắc chắn muốn xóa tài khoản? Hành động này không thể hoàn tác.')) return;
        try {
            await deleteMyAccount();
            notifyExternal({ title: 'Đã xóa', message: 'Tài khoản đã bị xóa', type: 'success' });
            logout();
            navigate('/');
        } catch (err) {
            notifyExternal({ title: 'Lỗi', message: 'Xóa tài khoản thất bại', type: 'error' });
        }
    };

    if (loading) return <div className="profile-container">Đang tải...</div>;

    // Show load error on page if present
    if (loadError) {
        return (
            <div className="profile-container">
                <h1>Hồ sơ cá nhân</h1>
                <div className="profile-card">
                    <div style={{ color: '#b91c1c', padding: 12, borderRadius: 6, background: '#fff5f5' }}>
                        Lỗi khi tải hồ sơ: {loadError}
                    </div>
                </div>
            </div>
        );
    }

    const fields = [
        { key: 'hoten', label: 'Họ tên' },
        { key: 'gioi', label: 'Giới tính' },
        { key: 'email', label: 'Email' },
        { key: 'trangthai', label: 'Trạng thái' },
        { key: 'sodienthoai', label: 'Số điện thoại' },
        { key: 'diachi', label: 'Địa chỉ' },
        { key: 'vaitro', label: 'Vai trò' },
        { key: 'ngaytao', label: 'Ngày tạo' },
        { key: 'ngaycapnhat', label: 'Ngày cập nhật' }
    ];

    const renderValue = (key) => {
        if (!details) return '';
        const val = details[key];
        if (key === 'gioi') {
            if (val === true || val === 1 || String(val) === '1') return 'Nam';
            if (val === false || val === 0 || String(val) === '0') return 'Nữ';
            return '';
        }
        if (key === 'vaitro') {
            // Updated mapping: 1 = Học viên, 2 = Giáo viên, 3 = Quản trị viên
            if (val === 1 || String(val) === '1') return 'Học viên';
            if (val === 2 || String(val) === '2') return 'Giáo viên';
            if (val === 3 || String(val) === '3') return 'Quản trị viên';
            return '';
        }
        if (key === 'ngaytao' || key === 'ngaycapnhat') {
            return val ? new Date(val).toLocaleString() : '';
        }
        return val === null || val === undefined ? '' : String(val);
    };

    return (
        <div className="profile-container">
            <h1>Hồ sơ cá nhân</h1>
            <div className="profile-card">
                <div className="profile-left">
                    <form onSubmit={handleSubmit}>
                        <div className="form-row"><label>Họ tên</label><input name="hoten" value={form.hoten} onChange={handleChange} /></div>
                        {/* Email is read-only; hide left-side input to avoid redundancy */}
                        <div className="form-row"><label>Số điện thoại</label><input name="sodienthoai" value={form.sodienthoai} onChange={handleChange} /></div>
                        <div className="form-row"><label>Địa chỉ</label><input name="diachi" value={form.diachi} onChange={handleChange} /></div>
                        <div className="form-row"><label>Giới tính</label>
                            <select name="gioi" value={form.gioi} onChange={handleChange} style={{ padding: '10px 12px', borderRadius: 8 }}>
                                <option value="1">Nam</option>
                                <option value="0">Nữ</option>
                            </select>
                        </div>
                        <div className="form-row">
                            <label>Avatar</label>
                            <div className="profile-avatar">
                                <img src={form.avatar || details?.avatar || '/assets/default-avatar.png'} alt="avatar" />
                                <div className="avatar-actions">
                                    <input type="file" accept="image/*" onChange={handleFileChange} id="avatarFile" style={{ display: 'none' }} />
                                    <label htmlFor="avatarFile" className="btn-primary" style={{ display: 'inline-block', padding: '8px 12px', cursor: 'pointer', color: 'white' }}>Chọn ảnh</label>

                                </div>
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                            <button type="submit" className="btn-primary" style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}>Lưu</button>
                            <button type="button" onClick={handleDelete} className="btn-danger">Xóa tài khoản</button>
                        </div>
                    </form>

                </div>

                <div className="profile-right">
                    <h3 style={{ marginTop: 0, marginBottom: 12, color: '#0d47a1' }}>Thông tin chi tiết</h3>
                    <div className="profile-full">
                        {fields.map(f => (
                            <div key={f.key} className="profile-row">
                                <strong>{f.label}</strong>
                                <span>{renderValue(f.key)}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Profile;
