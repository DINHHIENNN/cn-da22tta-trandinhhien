import axios from './axios';

// API để lấy danh sách tất cả khóa học
export const fetchCourses = async () => {
    try {
        const response = await axios.get('/courses');
        return response.data;
    } catch (error) {
        // Xử lý lỗi
        console.error('Lỗi khi lấy danh sách khóa học:', error);
        throw error;
    }
};