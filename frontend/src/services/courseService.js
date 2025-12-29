import axios from './axios';
/* Lấy danh sách khóa học */
export const fetchCourses = async () => {
    try {
        const response = await axios.get('/courses');
        return response.data;
    } catch (error) {
        console.error("Lỗi khi fetch danh sách khóa học:", error);
        throw error;
    }
};

/* Lấy chi tiết khóa học */
export const fetchCourseDetail = async (makhoahoc) => {
    try {
        const response = await axios.get(`/courses/${makhoahoc}`);
        return response.data;
    } catch (error) {
        console.error("Lỗi khi fetch chi tiết khóa học:", error);
        throw error;
    }
};

/* Tạo khóa học mới */
export const createCourse = async (courseData) => {
    try {
        const response = await axios.post('/courses', courseData);
        return response.data;
    } catch (error) {
        console.error("Lỗi khi tạo khóa học:", error);
        throw error;
    }
};

/* Cập nhật khóa học */
export const updateCourse = async (makhoahoc, courseData) => {
    try {
        const response = await axios.put(`/courses/${makhoahoc}`, courseData);
        return response.data;
    } catch (error) {
        console.error("Lỗi khi cập nhật khóa học:", error);
        throw error;
    }
};

/* Xóa khóa học */
export const deleteCourse = async (makhoahoc) => {
    try {
        const response = await axios.delete(`/courses/${makhoahoc}`);
        return response.data;
    } catch (error) {
        console.error("Lỗi khi xóa khóa học:", error);
        throw error;
    }
};
