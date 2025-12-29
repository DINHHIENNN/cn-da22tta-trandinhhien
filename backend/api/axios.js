
import axios from 'axios';

const instance = axios.create({
    baseURL: 'http://localhost:5000/api', // Thay bằng cổng backend của bạn
    headers: {
        'Content-Type': 'application/json',
    },
});

// Thêm interceptor để tự động đính kèm token (nếu có)
instance.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

export default instance;