import axios from './axios';

export const getMyCourses = async () => {
    const res = await axios.get('/teacher/courses');
    return res.data;
};

export const createMyCourse = async (payload) => {
    const res = await axios.post('/teacher/courses', payload);
    return res.data;
};

export const updateMyCourse = async (makhoahoc, payload) => {
    const res = await axios.put(`/teacher/courses/${makhoahoc}`, payload);
    return res.data;
};

export const deleteMyCourse = async (makhoahoc) => {
    const res = await axios.delete(`/teacher/courses/${makhoahoc}`);
    return res.data;
};

export const getCourseStudents = async (makhoahoc) => {
    const res = await axios.get(`/teacher/courses/${makhoahoc}/students`);
    return res.data;
};

export const getCourseLessons = async (makhoahoc) => {
    const res = await axios.get(`/teacher/courses/${makhoahoc}/lessons`);
    return res.data;
};

export const createCourseLesson = async (makhoahoc, payload) => {
    const res = await axios.post(`/teacher/courses/${makhoahoc}/lessons`, payload);
    return res.data;
};

export const updateLesson = async (mabaihoc, payload) => {
    const res = await axios.put(`/teacher/lessons/${mabaihoc}`, payload);
    return res.data;
};

export const deleteLesson = async (mabaihoc) => {
    const res = await axios.delete(`/teacher/lessons/${mabaihoc}`);
    return res.data;
};

export const getMyStats = async () => {
    const res = await axios.get('/teacher/stats');
    return res.data;
};

export const getCourseStats = async (makhoahoc) => {
    const res = await axios.get(`/teacher/courses/${makhoahoc}/stats`);
    return res.data;
};
