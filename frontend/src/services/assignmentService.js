import axios from './axios';

export const fetchAssignmentDetail = async (mabaitap) => {
    try {
        const res = await axios.get(`/assignments/${mabaitap}`);
        return res.data;
    } catch (err) {
        console.error('Lỗi khi lấy chi tiết bài tập:', err);
        throw err;
    }
};

export const submitAssignment = async (mabaitap, payload) => {
    try {
        // If payload contains a File/Blob for audio, convert to base64 data URL first
        const preparePayload = async (p) => {
            if (!p || !p.dapanfileaudio) return p;
            const v = p.dapanfileaudio;
            // detect File/Blob in browser
            if (typeof Blob !== 'undefined' && (v instanceof Blob || (v && typeof v === 'object' && v.size && v.type))) {
                const toDataUrl = (file) => new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result);
                    reader.onerror = reject;
                    reader.readAsDataURL(file);
                });
                try {
                    const dataUrl = await toDataUrl(v);
                    // include original filename so backend can preserve it
                    return { ...p, dapanfileaudio: { data: dataUrl, filename: (v.name || null), type: (v.type || null) } };
                } catch (e) {
                    console.error('Failed to convert audio file to data URL', e);
                    return p;
                }
            }
            return p;
        };

        const toSend = await preparePayload(payload);
        const res = await axios.post(`/assignments/${mabaitap}/submit`, toSend);
        return res.data;
    } catch (err) {
        console.error('Lỗi khi nộp bài:', err);
        throw err;
    }
};

export const fetchSubmissionsByAssignment = async (mabaitap) => {
    try {
        const res = await axios.get(`/assignments/${mabaitap}/submissions`);
        return res.data;
    } catch (err) {
        console.error('Lỗi khi lấy danh sách nộp bài:', err);
        throw err;
    }
};

export const fetchMySubmissions = async () => {
    try {
        const res = await axios.get(`/submissions/my`);
        return res.data;
    } catch (err) {
        console.error('Lỗi khi lấy bài đã nộp của user:', err);
        throw err;
    }
};

export const deleteSubmission = async (manopbaitap) => {
    try {
        const res = await axios.delete(`/submissions/${manopbaitap}`);
        return res.data;
    } catch (err) {
        console.error('Lỗi khi xóa bài nộp:', err);
        throw err;
    }
};

export const createAssignment = async (mabaihoc, payload) => {
    try {
        const res = await axios.post(`/lessons/${mabaihoc}/assignments`, payload);
        return res.data;
    } catch (err) {
        console.error('Lỗi khi tạo bài tập:', err);
        throw err;
    }
};

export const updateAssignmentApi = async (mabaitap, payload) => {
    try {
        const res = await axios.put(`/assignments/${mabaitap}`, payload);
        return res.data;
    } catch (err) {
        console.error('Lỗi khi cập nhật bài tập:', err);
        throw err;
    }
};

export const deleteAssignmentApi = async (mabaitap) => {
    try {
        const res = await axios.delete(`/assignments/${mabaitap}`);
        return res.data;
    } catch (err) {
        console.error('Lỗi khi xóa bài tập:', err);
        throw err;
    }
};
