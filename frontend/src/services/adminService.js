import axios from './axios';

export const getUsers = async () => {
    try {
        const res = await axios.get('/admin/users');
        return res.data;
    } catch (err) {
        console.error('Error fetching users', err);
        throw err;
    }
};

export const updateUser = async (id, data) => {
    try {
        const res = await axios.put(`/admin/users/${id}`, data);
        return res.data;
    } catch (err) {
        console.error('Error updating user', err);
        throw err;
    }
};

export const deleteUser = async (id) => {
    try {
        const res = await axios.delete(`/admin/users/${id}`);
        return res.data;
    } catch (err) {
        console.error('Error deleting user', err);
        throw err;
    }
};

export const createUser = async (data) => {
    try {
        const res = await axios.post('/admin/users', data);
        return res.data;
    } catch (err) {
        console.error('Error creating user', err);
        throw err;
    }
};

export const getStats = async () => {
    try {
        const res = await axios.get('/admin/users/stats');
        return res.data;
    } catch (err) {
        console.error('Error fetching stats', err);
        throw err;
    }
};

export const exportStats = async (opts = {}) => {
    try {
        const params = new URLSearchParams();
        if (opts.fields) params.set('fields', Array.isArray(opts.fields) ? opts.fields.join(',') : opts.fields);
        if (opts.role) params.set('role', opts.role);
        if (opts.status) params.set('status', opts.status);
        if (typeof opts.includeAdmins !== 'undefined') params.set('includeAdmins', opts.includeAdmins ? 'true' : 'false');
        const url = `/admin/users/stats/export${params.toString() ? '?' + params.toString() : ''}`;
        const res = await axios.get(url, { responseType: 'blob' });
        return res.data;
    } catch (err) {
        console.error('Error exporting stats', err);
        throw err;
    }
};

export default { getUsers, updateUser, deleteUser, createUser, getStats, exportStats };
