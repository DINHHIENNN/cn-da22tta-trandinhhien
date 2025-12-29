import React, { useEffect, useState } from 'react';
import { getUsers, updateUser, deleteUser, createUser, getStats, exportStats } from '../../../services/adminService';
import { FaPlus } from 'react-icons/fa';
import '../../../styles/Admin.css';
import { toast } from 'react-toastify';

const UserManagement = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);

    const load = async () => {
        setLoading(true);
        try {
            const data = await getUsers();
            setUsers(data || []);
            // load stats as well
            try {
                const s = await getStats();
                setStats(s);
            } catch (e) {
                console.error('Failed to load stats', e);
            }
        } catch (err) {
            toast.error('Lấy danh sách người dùng thất bại');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, []);

    const [showAdd, setShowAdd] = useState(false);
    const [newUser, setNewUser] = useState({ hoten: '', email: '', password: '', role: 1, active: true });
    const [stats, setStats] = useState(null);
    const [showExportModal, setShowExportModal] = useState(false);
    const [exportFields, setExportFields] = useState(['manguoidung', 'hoten', 'email', 'sodienthoai', 'vaitro', 'trangthai', 'ngaytao', 'ngaycapnhat', 'coursesCreated', 'coursesEnrolled']);
    const [exportRoleFilter, setExportRoleFilter] = useState('');
    const [exportStatusFilter, setExportStatusFilter] = useState('');
    const [exportIncludeAdmins, setExportIncludeAdmins] = useState(false);

    const openAdd = () => { setNewUser({ hoten: '', email: '', password: '', role: 1, active: true }); setShowAdd(true); };
    const cancelAdd = () => setShowAdd(false);
    const saveAdd = async () => {
        try {
            const resp = await createUser(newUser);
            const u = resp.user;
            setUsers([...(users || []), u]);
            toast.success('Tạo người dùng thành công');
            setShowAdd(false);
        } catch (err) {
            const msg = err?.response?.data?.message || err.message || 'Tạo người dùng thất bại';
            toast.error(msg);
            console.error('Create user error:', err?.response?.data || err);
        }
    };

    const handleToggleActive = async (u) => {
        try {
            await updateUser(u.manguoidung, { active: !u.active });
            setUsers(users.map(x => x.manguoidung === u.manguoidung ? { ...x, active: !x.active } : x));
            toast.success('Cập nhật thành công');
        } catch (err) {
            toast.error('Cập nhật thất bại');
        }
    };

    const handleChangeRole = async (u, role) => {
        try {
            await updateUser(u.manguoidung, { role });
            setUsers(users.map(x => x.manguoidung === u.manguoidung ? { ...x, role } : x));
            toast.success('Cập nhật quyền thành công');
        } catch (err) {
            toast.error('Cập nhật quyền thất bại');
        }
    };

    const handleDelete = async (u) => {
        // Open confirmation modal instead of browser confirm
        setDeleteTarget(u);
    };

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const cancelDelete = () => setDeleteTarget(null);

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            setDeleting(true);
            await deleteUser(deleteTarget.manguoidung);
            setUsers(users.filter(x => x.manguoidung !== deleteTarget.manguoidung));
            toast.success('Đã xóa người dùng');
            setDeleteTarget(null);
        } catch (err) {
            const msg = err?.response?.data?.message || 'Xóa thất bại';
            toast.error(msg);
            console.error('Delete user error:', err?.response?.data || err);
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="admin-page">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h2>User Management</h2>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <button className="btn-primary" onClick={openAdd}><FaPlus /> Add User</button>
                    <button className="btn-primary" onClick={() => setShowExportModal(true)}>Export Stats</button>
                </div>
            </div>
            {stats && (
                <div className="stats-panel" style={{ marginBottom: 16, display: 'flex', gap: 16 }}>
                    <div className="stat-card">
                        <div className="stat-label">Total Users</div>
                        <div className="stat-value">{stats.total}</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-label">Total Courses</div>
                        <div className="stat-value">{stats.totalCourses || 3}</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-label">By Role</div>
                        <div className="stat-value">
                            {Object.entries(stats.byRole || {}).map(([k, v]) => (<div key={k}>{k}: {v}</div>))}
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-label">By Status</div>
                        <div className="stat-value">
                            {Object.entries(stats.byStatus || {}).map(([k, v]) => (<div key={k}>{k}: {v}</div>))}
                        </div>
                    </div>
                </div>
            )}

            {showExportModal && (
                <div className="modal-overlay">
                    <div className="modal">
                        <h3>Select fields to export</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <label><input type="checkbox" checked={exportFields.includes('manguoidung')} onChange={(e) => {
                                setExportFields(f => e.target.checked ? Array.from(new Set([...f, 'manguoidung'])) : f.filter(x => x !== 'manguoidung'))
                            }} /> Mã người dùng</label>
                            <label><input type="checkbox" checked={exportFields.includes('hoten')} onChange={(e) => {
                                setExportFields(f => e.target.checked ? Array.from(new Set([...f, 'hoten'])) : f.filter(x => x !== 'hoten'))
                            }} /> Họ tên</label>
                            
                            
                            <label><input type="checkbox" checked={exportFields.includes('email')} onChange={(e) => {
                                setExportFields(f => e.target.checked ? Array.from(new Set([...f, 'email'])) : f.filter(x => x !== 'email'))
                            }} /> Email</label>
                            <label><input type="checkbox" checked={exportFields.includes('sodienthoai')} onChange={(e) => {
                                setExportFields(f => e.target.checked ? Array.from(new Set([...f, 'sodienthoai'])) : f.filter(x => x !== 'sodienthoai'))
                            }} /> Phone</label>
                            <label><input type="checkbox" checked={exportFields.includes('avatar')} onChange={(e) => {
                                setExportFields(f => e.target.checked ? Array.from(new Set([...f, 'avatar'])) : f.filter(x => x !== 'avatar'))
                            }} /> Avatar</label>
                            <label><input type="checkbox" checked={exportFields.includes('vaitro')} onChange={(e) => {
                                setExportFields(f => e.target.checked ? Array.from(new Set([...f, 'vaitro'])) : f.filter(x => x !== 'vaitro'))
                            }} /> Role</label>
                            <label><input type="checkbox" checked={exportFields.includes('trangthai')} onChange={(e) => {
                                setExportFields(f => e.target.checked ? Array.from(new Set([...f, 'trangthai'])) : f.filter(x => x !== 'trangthai'))
                            }} /> Status</label>
                            <label><input type="checkbox" checked={exportFields.includes('ngaytao')} onChange={(e) => {
                                setExportFields(f => e.target.checked ? Array.from(new Set([...f, 'ngaytao'])) : f.filter(x => x !== 'ngaytao'))
                            }} /> Created At</label>
                            <label><input type="checkbox" checked={exportFields.includes('ngaycapnhat')} onChange={(e) => {
                                setExportFields(f => e.target.checked ? Array.from(new Set([...f, 'ngaycapnhat'])) : f.filter(x => x !== 'ngaycapnhat'))
                            }} /> Updated At</label>
                            <label><input type="checkbox" checked={exportFields.includes('coursesCreated')} onChange={(e) => {
                                setExportFields(f => e.target.checked ? Array.from(new Set([...f, 'coursesCreated'])) : f.filter(x => x !== 'coursesCreated'))
                            }} /> Courses Created</label>
                            <label><input type="checkbox" checked={exportFields.includes('coursesEnrolled')} onChange={(e) => {
                                setExportFields(f => e.target.checked ? Array.from(new Set([...f, 'coursesEnrolled'])) : f.filter(x => x !== 'coursesEnrolled'))
                            }} /> Courses Enrolled</label>

                            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                    <label> Filter by role:</label>
                                <select value={exportRoleFilter} onChange={(e) => setExportRoleFilter(e.target.value)}>
                                        <option value="">All</option>
                                        <option value="1">Student</option>
                                        <option value="2">Teacher</option>
                                        <option value="3">Admin</option>
                                </select>
                            </div>

                            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                <label> Filter by status:</label>
                                <select value={exportStatusFilter} onChange={(e) => setExportStatusFilter(e.target.value)}>
                                        <option value="">All</option>
                                    {(() => {
                                        const statusKeys = (stats && stats.byStatus) ? Object.keys(stats.byStatus) : ['Active', 'Disabled'];
                                        return statusKeys.map(s => (<option key={s} value={s}>{s}</option>));
                                    })()}
                                </select>
                            </div>
                                <label style={{ marginTop: 8 }}><input type="checkbox" checked={exportIncludeAdmins} onChange={(e) => setExportIncludeAdmins(e.target.checked)} /> Include Admin accounts (excluded by default)</label>
                        </div>
                        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                                <button className="btn-secondary" onClick={() => setShowExportModal(false)}>Cancel</button>
                                <button className="btn-primary" onClick={async () => {
                                try {
                                    const blob = await exportStats({ fields: exportFields, role: exportRoleFilter, status: exportStatusFilter, includeAdmins: exportIncludeAdmins });
                                    const url = window.URL.createObjectURL(blob);
                                    const a = document.createElement('a');
                                    a.href = url;
                                    a.download = 'user_stats.csv';
                                    document.body.appendChild(a);
                                    a.click();
                                    a.remove();
                                    window.URL.revokeObjectURL(url);
                                    setShowExportModal(false);
                                    toast.success('Đã xuất file');
                                } catch (e) {
                                    console.error('Export error', e);
                                    toast.error('Xuất file thất bại');
                                }
                            }}>Xuất</button>
                        </div>
                    </div>
                </div>
            )}
            {loading && <div>Loading...</div>}
            {!loading && (
                <table className="admin-users-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Full Name</th>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Active</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map(u => (
                            <tr key={u.manguoidung}>
                                <td>{u.manguoidung}</td>
                                <td>{u.hoten}</td>
                                <td>{u.email}</td>
                                <td>
                                    <select value={u.role} onChange={(e) => handleChangeRole(u, Number(e.target.value))}>
                                        <option value={1}>Student</option>
                                        <option value={2}>Teacher</option>
                                        <option value={3}>Admin</option>
                                    </select>
                                </td>
                                <td>
                                    <button onClick={() => handleToggleActive(u)} className={`btn ${u.active ? 'btn-true' : 'btn-false'}`}>
                                        {u.active ? 'Active' : 'Disabled'}
                                    </button>
                                </td>
                                <td>
                                    <button className="btn btn-danger" onClick={() => handleDelete(u)}>Delete</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            {showAdd && (
                <div className="modal-overlay">
                    <div className="modal">
                        <h3>Add New User</h3>
                        <div className="form-group">
                            <label>Full Name</label>
                            <input value={newUser.hoten} onChange={(e) => setNewUser({ ...newUser, hoten: e.target.value })} />
                        </div>
                        <div className="form-group">
                            <label>Email</label>
                            <input value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} />
                        </div>
                        <div className="form-group">
                            <label>Password</label>
                            <input value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} />
                        </div>
                        <div className="form-row">
                            <div className="form-group">
                                <label>Role</label>
                                <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: Number(e.target.value) })}>
                                    <option value={1}>Student</option>
                                    <option value={2}>Teacher</option>
                                    <option value={3}>Admin</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Status</label>
                                <select value={newUser.active ? 'active' : 'disabled'} onChange={(e) => setNewUser({ ...newUser, active: e.target.value === 'active' })}>
                                    <option value="active">Active</option>
                                    <option value="disabled">Disabled</option>
                                </select>
                            </div>
                        </div>
                        <div className="form-actions">
                            <button className="btn-secondary" onClick={cancelAdd}>Cancel</button>
                            <button className="btn-primary" onClick={saveAdd}>Create</button>
                        </div>
                    </div>
                </div>
            )}
            {/* Delete confirmation modal */}
            {deleteTarget && (
                <div className="modal-overlay">
                    <div className="modal">
                        <h3>Confirm Delete</h3>
                        <p>Are you sure you want to delete user <strong>{deleteTarget.hoten || deleteTarget.email}</strong>? This action cannot be undone.</p>
                        <div className="form-actions">
                            <button className="btn-secondary" onClick={cancelDelete} disabled={deleting}>Cancel</button>
                            <button className="btn-primary" onClick={confirmDelete} disabled={deleting}>{deleting ? 'Deleting...' : 'Confirm Delete'}</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UserManagement;
