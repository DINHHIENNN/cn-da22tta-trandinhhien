// File: frontend/src/services/enrollmentService.js
import axios from './axios';

/* Đăng ký khóa học */
export const enrollCourse = async (enrollmentData) => {
    try {
        const response = await axios.post('/enrollments', enrollmentData);
        return response.data;
    } catch (error) {
        console.error("Lỗi khi đăng ký khóa học:", error);
        throw error;
    }
};

/* Lấy danh sách khóa học của người dùng */
export const getEnrolledCourses = async (manguoidung) => {
    try {
        const response = await axios.get(`/enrollments/user/${manguoidung}`);
        return response.data;
    } catch (error) {
        console.error("Lỗi khi lấy danh sách khóa học đã đăng ký:", error);
        throw error;
    }
};

/* Lấy thông tin enrollment chi tiết */
export const getEnrollmentDetail = async (manguoidung, makhoahoc) => {
    try {
        const response = await axios.get(`/enrollments/${manguoidung}/${makhoahoc}`);
        return response.data;
    } catch (error) {
        console.error("Lỗi khi lấy thông tin enrollment:", error);
        throw error;
    }
};

/* Cập nhật trạng thái enrollment */
export const updateEnrollmentStatus = async (manguoidung, makhoahoc, enrollmentData) => {
    try {
        const response = await axios.put(`/enrollments/${manguoidung}/${makhoahoc}`, enrollmentData);
        return response.data;
    } catch (error) {
        console.error("Lỗi khi cập nhật enrollment:", error);
        throw error;
    }
};

/* Hủy đăng ký khóa học */
export const unenrollCourse = async (manguoidung, makhoahoc) => {
    try {
        const response = await axios.delete(`/enrollments/${manguoidung}/${makhoahoc}`);
        return response.data;
    } catch (error) {
        console.error("Lỗi khi hủy đăng ký khóa học:", error);
        throw error;
    }
};

/* Lấy danh sách người dùng đã đăng ký một khóa học */
export const getCourseEnrollments = async (makhoahoc) => {
    try {
        const response = await axios.get(`/enrollments/course/${makhoahoc}`);
        return response.data;
    } catch (error) {
        console.error("Lỗi khi lấy danh sách enrollment:", error);
        throw error;
    }
};
