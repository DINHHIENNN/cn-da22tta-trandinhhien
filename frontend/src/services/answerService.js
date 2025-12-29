import axios from './axios';

export const fetchAssignmentAnswers = async (mabaitap) => {
    try {
        const res = await axios.get(`/assignments/${mabaitap}/answers`);
        return res.data;
    } catch (err) {
        console.error('Lỗi khi lấy giải đáp bài tập:', err);
        throw err;
    }
};

export const postAssignmentAnswer = async (mabaitap, content, parentId = null) => {
    try {
        const body = { content };
        if (parentId) body.parentId = parentId;
        const res = await axios.post(`/assignments/${mabaitap}/answers`, body);
        return res.data;
    } catch (err) {
        console.error('Lỗi khi gửi giải đáp:', err);
        throw err;
    }
};

export const updateAssignmentAnswer = async (id, content) => {
    try {
        const res = await axios.put(`/answers/${id}`, { content });
        return res.data;
    } catch (err) {
        console.error('Lỗi khi cập nhật giải đáp:', err);
        throw err;
    }
};

export const deleteAssignmentAnswer = async (id) => {
    try {
        const res = await axios.delete(`/answers/${id}`);
        return res.data;
    } catch (err) {
        console.error('Lỗi khi xóa giải đáp:', err);
        throw err;
    }
};
