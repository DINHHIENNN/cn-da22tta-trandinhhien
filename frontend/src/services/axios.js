import axios from 'axios';
import { notifyExternal } from '../context/AuthContext';

const instance = axios.create({
    baseURL: 'http://localhost:5000/api',
    headers: {
        'Content-Type': 'application/json',
    },
});

instance.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) config.headers.Authorization = `Bearer ${token}`;
        return config;
    },
    (error) => Promise.reject(error)
);

// Response interceptor: handle expired session (401) globally
instance.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error?.response?.status;
        if (status === 401) {
            // Notify user via in-app banner; require user to click to re-login
            try {
                notifyExternal({ title: 'Phiên đăng nhập', message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', requireLogin: true });
            } catch (e) {
                // fallback: log to console if notify not available
                console.warn('Session expired but notifier unavailable');
            }
        }
        return Promise.reject(error);
    }
);

export default instance;
