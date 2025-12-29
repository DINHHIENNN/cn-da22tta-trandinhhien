// File: frontend/src/services/lessonService.js
import axios from './axios';

/* Lấy danh sách bài học của một khóa học */
export const fetchLessonsByCourse = async (makhoahoc) => {
    try {
        const response = await axios.get(`/lessons/course/${makhoahoc}`);
        return response.data;
    } catch (error) {
        console.error("Lỗi khi fetch danh sách bài học:", error);
        throw error;
    }
};

/* Lấy chi tiết một bài học */
export const fetchLessonDetail = async (mabaihoc) => {
    try {
        const response = await axios.get(`/lessons/${mabaihoc}`);
        return response.data;
    } catch (error) {
        console.error("Lỗi khi fetch chi tiết bài học:", error);
        throw error;
    }
};

/* Lấy bình luận theo bài học */
export const fetchLessonComments = async (mabaihoc) => {
    try {
        const res = await axios.get(`/lessons/${mabaihoc}/comments`);
        return res.data;
    } catch (error) {
        console.error('Lỗi khi lấy bình luận:', error);
        throw error;
    }
};

/* Gửi bình luận cho bài học */
export const postLessonComment = async (mabaihoc, content, parentId = null) => {
    try {
        const body = { content };
        if (parentId) body.parentId = parentId;
        const res = await axios.post(`/lessons/${mabaihoc}/comments`, body);
        return res.data;
    } catch (error) {
        console.error('Lỗi khi gửi bình luận:', error);
        throw error;
    }
};

/* Xóa bình luận */
export const deleteLessonComment = async (mabaihoc, mabinhluan) => {
    try {
        const res = await axios.delete(`/lessons/${mabaihoc}/comments/${mabinhluan}`);
        return res.data;
    } catch (error) {
        console.error('Lỗi khi xóa bình luận:', error);
        throw error;
    }
};

/* Lấy danh sách bài tập của bài học */
export const fetchAssignmentsByLesson = async (mabaihoc) => {
    try {
        const res = await axios.get(`/lessons/${mabaihoc}/assignments`);
        return res.data;
    } catch (error) {
        console.error('Lỗi khi lấy bài tập của bài học:', error);
        throw error;
    }
};

/* Tạo bài học mới */
export const createLesson = async (lessonData) => {
    try {
        const response = await axios.post('/lessons', lessonData);
        return response.data;
    } catch (error) {
        console.error("Lỗi khi tạo bài học:", error);
        throw error;
    }
};

/* Cập nhật bài học */
export const updateLesson = async (mabaihoc, lessonData) => {
    try {
        const response = await axios.put(`/lessons/${mabaihoc}`, lessonData);
        return response.data;
    } catch (error) {
        console.error("Lỗi khi cập nhật bài học:", error);
        throw error;
    }
};

/* Xóa bài học */
export const deleteLesson = async (mabaihoc) => {
    try {
        const response = await axios.delete(`/lessons/${mabaihoc}`);
        return response.data;
    } catch (error) {
        console.error("Lỗi khi xóa bài học:", error);
        throw error;
    }
};
