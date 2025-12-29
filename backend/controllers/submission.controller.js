// Clean, single implementation for submission handling and auto-grading
const { NopBaiTap: Nop, BaiTap: Assignment, User: UserModel, BaiHoc: LessonModel, ThongBao, KhoaHoc } = require('../models');
const { Op } = require('sequelize');

// Generate an incremental submission code like 'NB00' + <incrementing number>
async function generateSubmissionCode() {
    try {
        // find all existing codes that start with NB00 and compute max numeric suffix
        const rows = await Nop.findAll({
            where: { MaNopBaiTap: { [Op.like]: 'NB00%' } },
            attributes: ['MaNopBaiTap']
        });
        let max = 0;
        rows.forEach(r => {
            try {
                const v = r.MaNopBaiTap || '';
                const m = v.match(/^NB00(\d+)$/);
                if (m && m[1]) {
                    const n = parseInt(m[1], 10);
                    if (!isNaN(n) && n > max) max = n;
                }
            } catch (e) { }
        });
        const next = max + 1;
        return `NB00${next}`;
    } catch (e) {
        // fallback to timestamp based code if DB lookup fails
        const ts = Date.now().toString().slice(-8);
        return `NB${ts}`;
    }
}

// POST /api/assignments/:mabaitap/submit
exports.submitAssignment = async (req, res) => {
    try {
        const { mabaitap } = req.params;
        const userId = req.user?.id;
        const { dapanbaiviet, dapantracnghiem, dapanfileaudio } = req.body;

        if (!userId) return res.status(401).json({ message: 'Chưa đăng nhập.' });

        const assignment = await Assignment.findByPk(mabaitap);
        if (!assignment) return res.status(404).json({ message: 'Không tìm thấy bài tập.' });

        // Count existing (non-deleted) submissions for this user+assignment
        const submittedCount = await Nop.count({ where: { MaBaiTap: mabaitap, manguoidung: userId, TrangThai: { [Op.ne]: 'deleted' } } });
        if (typeof assignment.SoLanDuocLam === 'number' && submittedCount >= assignment.SoLanDuocLam) {
            return res.status(400).json({ message: `Bạn đã nộp bài ${submittedCount} lần. Chỉ được nộp tối đa ${assignment.SoLanDuocLam} lần.` });
        }

        console.log('submitAssignment payload:', { mabaitap, userId, hasEssay: !!dapanbaiviet, hasMCQ: !!dapantracnghiem, hasAudio: !!dapanfileaudio });
        try {
            if (dapanfileaudio) {
                const info = { type: typeof dapanfileaudio };
                if (typeof dapanfileaudio === 'string') info.preview = dapanfileaudio.slice(0, 80);
                if (typeof dapanfileaudio === 'object') info.keys = Object.keys(dapanfileaudio);
                console.log('dapanfileaudio detail:', info);
            }
        } catch (e) { }

        // Helper: if client sent a base64 data URL for audio, save it to uploads and return relative path
        const fs = require('fs');
        const path = require('path');
        const saveBase64ToUploads = async (input) => {
            // Accept either a data URL string, or an object { data: dataUrl, filename, type }
            let dataUrl = null;
            let originalName = null;
            if (!input) return null;
            if (typeof input === 'string') dataUrl = input;
            else if (typeof input === 'object') {
                dataUrl = input.data || input.dataUrl || null;
                originalName = input.filename || input.name || null;
            }
            if (!dataUrl || typeof dataUrl !== 'string') return null;
            if (!dataUrl.startsWith('data:')) return null;
            try {
                const matches = dataUrl.match(/^data:(audio\/[a-z0-9.+-]+);base64,(.+)$/i);
                if (!matches) return null;
                const mime = matches[1];
                const b64 = matches[2];
                const ext = mime.split('/')[1] || 'ogg';

                // Sanitize and build filename. Preserve original filename if provided.
                let safeName = null;
                if (originalName && typeof originalName === 'string') {
                    // extract basename and allow alphanum, dash, underscore, dot
                    safeName = path.basename(originalName).replace(/[^a-zA-Z0-9.\-_]/g, '_');
                    // ensure extension exists and matches mime; if not, append ext
                    if (!safeName.includes('.')) safeName = `${safeName}.${ext}`;
                } else {
                    safeName = `submission_${Date.now()}.${ext}`;
                }

                // prefix timestamp to avoid collisions
                const filename = `${Date.now()}_${safeName}`;
                // Save into backend/public/uploads so express static '/uploads' serves it
                const uploadsDir = path.resolve(__dirname, '../public/uploads');
                if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
                const filepath = path.join(uploadsDir, filename);
                fs.writeFileSync(filepath, Buffer.from(b64, 'base64'));
                try { console.log('Saved uploaded submission file:', { filename, filepath, originalName }); } catch (e) { }
                // return server-relative path used by frontend prefixing
                return `/uploads/${filename}`;
            } catch (e) {
                console.error('Failed to save base64 upload', e);
                return null;
            }
        };

        // If an existing submission exists, update it; otherwise create new (with retry to avoid PK collisions)
        let submission = await Nop.findOne({ where: { MaBaiTap: mabaitap, manguoidung: userId } });

        if (submission) {
            submission.DapAnBaiViet = dapanbaiviet || submission.DapAnBaiViet || null;
            submission.DapAnTracNghiem = dapantracnghiem || submission.DapAnTracNghiem || null;
            // Accept either dataURL string or object { data, filename }
            const isDataObj = dapanfileaudio && typeof dapanfileaudio === 'object' && typeof dapanfileaudio.data === 'string' && dapanfileaudio.data.startsWith('data:');
            const isDataStr = dapanfileaudio && typeof dapanfileaudio === 'string' && dapanfileaudio.startsWith('data:');
            if (isDataStr || isDataObj) {
                console.log('Saving base64 audio for existing submission...');
                const saved = await saveBase64ToUploads(dapanfileaudio);
                console.log('Saved path from saveBase64ToUploads:', saved);
                submission.DapAnFileAudio = saved || submission.DapAnFileAudio || null;
            } else {
                // could be a URL/path string or null
                submission.DapAnFileAudio = (typeof dapanfileaudio === 'string' ? dapanfileaudio : (dapanfileaudio && (dapanfileaudio.url || dapanfileaudio.path) ? (dapanfileaudio.url || dapanfileaudio.path) : submission.DapAnFileAudio)) || submission.DapAnFileAudio || null;
            }
            submission.ThoiGianNop = new Date();
            submission.DiemSo = null;
            await submission.save();
        } else {
            for (let i = 0; i < 5; i++) {
                try {
                    const code = await generateSubmissionCode();
                    submission = await Nop.create({
                        MaNopBaiTap: code,
                        MaBaiTap: mabaitap,
                        manguoidung: userId,
                        DapAnBaiViet: dapanbaiviet || null,
                        DapAnTracNghiem: dapantracnghiem || null,
                        DapAnFileAudio: null,
                        ThoiGianNop: new Date(),
                        DiemSo: null
                    });
                    // if client sent base64 audio (string or object), save file and update record
                    const isDataObj = dapanfileaudio && typeof dapanfileaudio === 'object' && typeof dapanfileaudio.data === 'string' && dapanfileaudio.data.startsWith('data:');
                    const isDataStr = dapanfileaudio && typeof dapanfileaudio === 'string' && dapanfileaudio.startsWith('data:');
                    if ((isDataStr || isDataObj) && submission) {
                        try {
                            const saved = await saveBase64ToUploads(dapanfileaudio);
                            if (saved) {
                                submission.DapAnFileAudio = saved;
                                await submission.save();
                            }
                        } catch (e) {
                            console.error('Failed to persist base64 file after create', e);
                        }
                    } else if (submission && typeof dapanfileaudio === 'string') {
                        // if backend received a path string directly, set it
                        submission.DapAnFileAudio = dapanfileaudio || submission.DapAnFileAudio || null;
                        await submission.save();
                    }
                    break;
                } catch (err) {
                    console.warn('Create submission failed, attempt', i + 1, err?.message || err);
                    if (i === 4) throw err;
                    await new Promise(r => setTimeout(r, 50));
                }
            }
        }

        // Determine whether to auto-grade (quiz / listening)
        const atype = (assignment.LoaiBaiTap || assignment.loaibaitap || '').toString().toLowerCase();
        const isAutoGrade = atype.includes('quiz') || atype.includes('listen') || atype.includes('nghe') || atype.includes('listening');

        if (isAutoGrade && submission) {
            try {
                let submitted = dapantracnghiem ?? submission.DapAnTracNghiem;
                if (typeof submitted === 'string') {
                    try { submitted = JSON.parse(submitted); } catch (e) { submitted = {}; }
                }
                if (!submitted || typeof submitted !== 'object') submitted = {};

                let raw = assignment.ChonDapAn || assignment.chondapan || assignment.chon_dap_an || null;
                let correctObj = raw;
                if (typeof raw === 'string') {
                    try { correctObj = JSON.parse(raw); } catch (e) { correctObj = null; }
                }
                if (Array.isArray(correctObj)) {
                    const tmp = {};
                    correctObj.forEach((it, idx) => { tmp[`cau${idx + 1}`] = it; });
                    correctObj = tmp;
                }

                if (correctObj && typeof correctObj === 'object') {
                    const expectedMap = {};
                    Object.entries(correctObj).forEach(([qid, q]) => {
                        if (!q) return;
                        const opts = {
                            a: (q.a || q.optionA || q.optA || '').toString(),
                            b: (q.b || q.optionB || q.optB || '').toString(),
                            c: (q.c || q.optionC || q.optC || '').toString(),
                            d: (q.d || q.optionD || q.optD || '').toString(),
                            e: (q.e || q.optionE || q.optE || '').toString()
                        };
                        let ans = q.dapan_dung || q.dapan || q.correctAnswer || q.answer || null;
                        if (ans !== undefined && ans !== null) {
                            const s = ans.toString().trim().toLowerCase();
                            if (/^[a-e]$/.test(s)) expectedMap[qid] = s;
                            else {
                                Object.entries(opts).some(([letter, text]) => {
                                    if (!text) return false;
                                    if (text.toString().trim().toLowerCase() === s) { expectedMap[qid] = letter; return true; }
                                    return false;
                                });
                            }
                        } else expectedMap[qid] = null;
                    });

                    const total = Object.keys(expectedMap).length || 0;
                    let correctCount = 0;
                    if (total > 0) {
                        Object.entries(expectedMap).forEach(([qid, expectedLetter]) => {
                            const sel = submitted[qid];
                            if (!sel) return;
                            let selLetter = null;
                            if (typeof sel === 'string' && /^[a-e]$/i.test(sel.trim())) selLetter = sel.trim().toLowerCase();
                            else if (typeof sel === 'string') {
                                const s = sel.trim().toLowerCase();
                                const q = correctObj[qid] || {};
                                const opts = {
                                    a: (q.a || q.optionA || q.optA || '').toString(),
                                    b: (q.b || q.optionB || q.optB || '').toString(),
                                    c: (q.c || q.optionC || q.optC || '').toString(),
                                    d: (q.d || q.optionD || q.optD || '').toString(),
                                    e: (q.e || q.optionE || q.optE || '').toString()
                                };
                                Object.entries(opts).some(([letter, text]) => {
                                    if (!text) return false;
                                    if (text.toString().trim().toLowerCase() === s) { selLetter = letter; return true; }
                                    return false;
                                });
                            }
                            if (selLetter && expectedLetter && selLetter === expectedLetter) correctCount += 1;
                        });
                    }
                    const maxScore = parseFloat(assignment.DiemToiDa || assignment.diemtoida || 10) || 10;
                    // Score per question = maxScore / totalQuestions
                    const perQuestion = total > 0 ? (maxScore / total) : 0;
                    const score = Math.round((correctCount * perQuestion) * 100) / 100;

                    submission.DiemSo = score;
                    await submission.save();
                }
            } catch (e) {
                console.error('Lỗi khi auto-chấm:', e);
            }
        }

        const statusCode = submission ? (submission.MaNopBaiTap ? 201 : 200) : 201;

        // Notify course author/teacher that a student submitted an assignment
        try {
            const fullAssignment = await Assignment.findByPk(mabaitap, {
                include: [{ model: LessonModel, as: 'BaiHoc', include: [{ model: KhoaHoc, as: 'KhoaHoc', include: [{ model: UserModel, as: 'NguoiTao', attributes: ['manguoidung'] }] }] }]
            });
            let teacherId = null;
            if (fullAssignment && fullAssignment.BaiHoc && fullAssignment.BaiHoc.KhoaHoc && fullAssignment.BaiHoc.KhoaHoc.NguoiTao) {
                teacherId = fullAssignment.BaiHoc.KhoaHoc.NguoiTao.manguoidung;
            }
            if (teacherId && teacherId !== (req.user?.id || req.user?.manguoidung)) {
                const code = 'TB' + Date.now().toString().slice(-8);
                const message = `Học viên đã nộp bài tập: ${assignment.TenBaiTap || assignment.tenbaitap || ''}`;
                console.log('[notify] will create notification for teacherId:', teacherId, 'message:', message);

                // Build teacher management path if we can find course/lesson/assignment ids
                let path = `/teacher/submissions/${submission.MaNopBaiTap || ''}`;
                try {
                    const maBaiHoc = fullAssignment?.BaiHoc?.MaBaiHoc || fullAssignment?.BaiHoc?.mabaihoc || null;
                    const maKhoaHoc = fullAssignment?.BaiHoc?.MaKhoaHoc || fullAssignment?.BaiHoc?.makhoahoc || null;
                    if (maKhoaHoc && maBaiHoc) {
                        path = `/teacher/courses/${maKhoaHoc}/lessons/${maBaiHoc}/assignments/${mabaitap}/submissions`;
                    }
                } catch (e) { /* ignore */ }

                const createdNotif = await ThongBao.create({ MaThongBao: code, manguoidung: teacherId, loai: 'submission', noidung: message, maentitylienquan: submission.MaNopBaiTap || null, loaientity: 'submission', duongdan: path });
                console.log('[notify] created notification:', createdNotif && (createdNotif.MaThongBao || createdNotif.mathongbao) ? (createdNotif.MaThongBao || createdNotif.mathongbao) : createdNotif);
            }
        } catch (e) {
            console.error('Failed to create notification after submission:', e);
        }

        return res.status(201).json({ message: 'Nộp bài thành công!', submission });
    } catch (error) {
        console.error('Lỗi khi nộp bài:', error);
        return res.status(500).json({ message: 'Lỗi server khi nộp bài.', error: error.message });
    }
};

// GET /api/submissions/assignment/:mabaitap
exports.getSubmissionsByAssignment = async (req, res) => {
    try {
        const { mabaitap } = req.params;
        const submissions = await Nop.findAll({
            where: { MaBaiTap: mabaitap, TrangThai: { [Op.ne]: 'deleted' } },
            include: [
                { model: UserModel, as: 'NguoiNop', attributes: ['manguoidung', 'hoten', 'email'] },
                { model: Assignment, as: 'BaiTap', attributes: ['MaBaiTap', 'TenBaiTap', 'DiemToiDa', 'MaBaiHoc', 'LoaiBaiTap', 'ChonDapAn'] }
            ],
            order: [['ThoiGianNop', 'DESC']]
        });
        res.json(submissions);
    } catch (error) {
        console.error('Lỗi khi lấy danh sách nộp bài:', error);
        res.status(500).json({ message: 'Lỗi server khi lấy danh sách nộp bài.' });
    }
};

// GET /api/submissions/my
exports.getMySubmissions = async (req, res) => {
    try {
        const userId = req.user?.id;
        if (!userId) return res.status(401).json({ message: 'Chưa đăng nhập.' });
        const submissions = await Nop.findAll({
            where: { manguoidung: userId, TrangThai: { [Op.ne]: 'deleted' } },
            include: [{ model: Assignment, as: 'BaiTap', attributes: ['MaBaiTap', 'TenBaiTap', 'DiemToiDa', 'MaBaiHoc'], include: [{ model: LessonModel, as: 'BaiHoc', attributes: ['TenBaiHoc', 'MaKhoaHoc'] }] }],
            order: [['ThoiGianNop', 'DESC']]
        });
        res.json(submissions);
    } catch (error) {
        console.error('Lỗi khi lấy bài đã nộp:', error);
        res.status(500).json({ message: 'Lỗi server khi lấy bài đã nộp.' });
    }
};

// GET /api/submissions/:manopbaitap
exports.getSubmissionDetail = async (req, res) => {
    try {
        const { manopbaitap } = req.params;
        const submission = await Nop.findByPk(manopbaitap, { include: [{ model: UserModel, as: 'NguoiNop', attributes: ['manguoidung', 'hoten', 'email'] }, { model: Assignment, as: 'BaiTap', include: [{ model: LessonModel, as: 'BaiHoc', attributes: ['MaBaiHoc', 'TenBaiHoc'] }] }] });
        if (!submission || submission.TrangThai === 'deleted') return res.status(404).json({ message: 'Không tìm thấy bài nộp.' });
        res.json(submission);
    } catch (error) {
        console.error('Lỗi khi xem chi tiết bài nộp:', error);
        res.status(500).json({ message: 'Lỗi server khi xem chi tiết bài nộp.' });
    }
};

// POST /api/submissions/:manopbaitap/grade
exports.gradeSubmission = async (req, res) => {
    try {
        const { manopbaitap } = req.params;
        const { diemso, feedback } = req.body;
        if (diemso === undefined || diemso === null) {
            return res.status(400).json({ message: 'Điểm số là bắt buộc.' });
        }
        const submission = await Nop.findByPk(manopbaitap);
        if (!submission) {
            return res.status(404).json({ message: 'Không tìm thấy bài nộp.' });
        }
        submission.DiemSo = parseFloat(diemso);
        if (feedback !== undefined) submission.NhanXet = feedback;
        submission.TrangThai = 'graded';
        await submission.save();
        try {
            // create notification for the student
            const code = 'TB' + Date.now().toString().slice(-8);
            const owner = submission.manguoidung;
            const message = `Bài nộp của bạn đã được chấm: ${submission.DiemSo}${feedback ? ' — Nhận xét: ' + (feedback || '') : ''}`;
            // Build a student-friendly path: assignment detail page with query to open submission
            const maBaiTap = submission.MaBaiTap || submission.mabaitap || null;
            const manop = submission.MaNopBaiTap || submission.manopbaitap || '';
            const path = maBaiTap ? `/assignments/${maBaiTap}?manop=${manop}` : `/submissions/${manop}`;
            await ThongBao.create({ MaThongBao: code, manguoidung: owner, loai: 'grade', noidung: message, maentitylienquan: manop, loaientity: 'submission', duongdan: path });
        } catch (e) {
            console.error('Failed to create notification after grading:', e);
        }
        res.json({ message: 'Chấm điểm thành công.', submission });
    } catch (error) {
        console.error('Lỗi khi chấm điểm:', error);
        res.status(500).json({ message: 'Lỗi server khi chấm điểm.' });
    }
};

// DELETE /api/submissions/:manopbaitap - allow owner to delete their submission
exports.deleteSubmission = async (req, res) => {
    try {
        const { manopbaitap } = req.params;
        const userId = req.user?.id;
        if (!userId) return res.status(401).json({ message: 'Chưa đăng nhập.' });
        const submission = await Nop.findByPk(manopbaitap);
        if (!submission) return res.status(404).json({ message: 'Không tìm thấy bài nộp.' });
        // Allow deletion if owner or teacher/admin (roles 2 or 3)
        if (submission.manguoidung !== userId && !(req.user?.role === 2 || req.user?.role === 3)) {
            return res.status(403).json({ message: 'Bạn không có quyền xóa bài nộp này.' });
        }
        // Soft-delete: mark TrangThai so that historical attempts still count
        submission.TrangThai = 'deleted';
        await submission.save();
        return res.json({ message: 'Bản ghi đã được đánh dấu là xóa (soft-deleted).' });
    } catch (err) {
        console.error('Lỗi khi xóa bài nộp:', err);
        return res.status(500).json({ message: 'Lỗi server khi xóa bài nộp.' });
    }
};

// GET /api/submissions/:manopbaitap - Xem chi tiết bài nộp
exports.getSubmissionDetail = async (req, res) => {
    try {
        const { manopbaitap } = req.params;

        const submission = await Nop.findByPk(manopbaitap, {
            include: [
                {
                    model: UserModel,
                    as: 'NguoiNop',
                    attributes: ['manguoidung', 'hoten', 'email']
                },
                {
                    model: Assignment,
                    as: 'BaiTap',
                    include: [
                        {
                            model: LessonModel,
                            as: 'BaiHoc',
                            attributes: ['MaBaiHoc', 'TenBaiHoc']
                        }
                    ]
                }
            ]
        });

        if (!submission) {
            return res.status(404).json({ message: 'Không tìm thấy bài nộp.' });
        }

        res.json(submission);
    } catch (error) {
        console.error('Lỗi khi xem chi tiết bài nộp:', error);
        res.status(500).json({ message: 'Lỗi server khi xem chi tiết bài nộp.' });
    }
};

// Note: gradeSubmission implemented earlier (keeps feedback). Duplicate removed.
