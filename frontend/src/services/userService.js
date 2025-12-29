import axios from './axios';

export const getMyProfile = async () => {
    try {
        const res = await axios.get('/users/me');
        return res.data;
    } catch (err) {
        console.error('Error fetching profile', err);
        throw err;
    }
};

export const updateMyProfile = async (data) => {
    try {
        const res = await axios.put('/users/me', data);
        return res.data;
    } catch (err) {
        console.error('Error updating profile', err);
        throw err;
    }
};

export const uploadAvatar = async (file) => {
    try {
        const fd = new FormData();
        fd.append('avatar', file);
        const token = localStorage.getItem('token');
        // Use fetch for FormData upload to avoid axios header/content-type issues
        const resp = await fetch('http://localhost:5000/api/users/me/avatar', {
            method: 'POST',
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            body: fd
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data?.message || `Upload failed: ${resp.status}`);
        return data;
    } catch (err) {
        console.error('Error uploading avatar', err);
        throw err;
    }
};

export const deleteMyAccount = async () => {
    try {
        const res = await axios.delete('/users/me');
        return res.data;
    } catch (err) {
        console.error('Error deleting account', err);
        throw err;
    }
};
