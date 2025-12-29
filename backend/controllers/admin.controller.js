const { User, KhoaHoc, BaiHoc, Enrollment } = require('../models');
const { Op } = require('sequelize');

// List all users (admin only)
exports.listUsers = async (req, res) => {
    try {
        // Map DB column names (vaitro, trangthai) to frontend-friendly fields (role, active)
        const users = await User.findAll({ attributes: ['manguoidung', 'hoten', 'email', 'vaitro', 'avatar', 'trangthai'] });
        const mapped = users.map(u => ({
            manguoidung: u.manguoidung,
            hoten: u.hoten,
            email: u.email,
            role: u.vaitro,
            avatar: u.avatar,
            // Normalize trangthai to boolean active (Active => true)
            active: (u.trangthai || '').toLowerCase() === 'active'
        }));
        res.json(mapped);
    } catch (err) {
        console.error('Failed to list users:', err);
        res.status(500).json({ message: 'Lỗi server khi lấy danh sách người dùng.' });
    }
};

// Update user (role / active)
exports.updateUser = async (req, res) => {
    try {
        const { id } = req.params;
        const { role, active } = req.body;
        const user = await User.findByPk(id);
        if (!user) return res.status(404).json({ message: 'Không tìm thấy người dùng.' });

        // Map frontend fields to DB columns
        if (typeof role !== 'undefined') user.vaitro = role;
        if (typeof active !== 'undefined') user.trangthai = active ? 'Active' : 'Disabled';
        await user.save();

        const mapped = {
            manguoidung: user.manguoidung,
            hoten: user.hoten,
            email: user.email,
            role: user.vaitro,
            avatar: user.avatar,
            active: (user.trangthai || '').toLowerCase() === 'active'
        };

        res.json({ message: 'Cập nhật thành công.', user: mapped });
    } catch (err) {
        console.error('Failed to update user:', err);
        res.status(500).json({ message: 'Lỗi server khi cập nhật người dùng.' });
    }
};

// Delete user
exports.deleteUser = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findByPk(id);
        if (!user) return res.status(404).json({ message: 'Không tìm thấy người dùng.' });
        await user.destroy();
        res.json({ message: 'Đã xóa người dùng.' });
    } catch (err) {
        console.error('Failed to delete user:', err);
        res.status(500).json({ message: 'Lỗi server khi xóa người dùng.' });
    }
};

// Create new user (admin)
exports.createUser = async (req, res) => {
    try {
        const { hoten, email, password, role = 1, active = true } = req.body;
        if (!hoten || !email) {
            return res.status(400).json({ message: 'Vui lòng cung cấp họ tên và email.' });
        }

        // check email exists
        const exists = await User.findOne({ where: { email } });
        if (exists) return res.status(409).json({ message: 'Email đã tồn tại.' });

        // generate new manguoidung like ND001
        const lastUser = await User.findOne({
            order: [['manguoidung', 'DESC']],
            attributes: ['manguoidung'],
            where: {
                manguoidung: { [require('sequelize').Op.like]: 'ND%' }
            }
        });
        let newUserCode = 'ND001';
        if (lastUser && lastUser.manguoidung) {
            const lastNumber = parseInt(lastUser.manguoidung.substring(2)) || 0;
            newUserCode = `ND${String(lastNumber + 1).padStart(3, '0')}`;
        }

        const newUser = await User.create({
            manguoidung: newUserCode,
            hoten,
            email,
            matkhau: password || Math.random().toString(36).slice(-8),
            vaitro: role,
            trangthai: active ? 'Active' : 'Disabled'
        });

        const mapped = {
            manguoidung: newUser.manguoidung,
            hoten: newUser.hoten,
            email: newUser.email,
            role: newUser.vaitro,
            avatar: newUser.avatar,
            active: (newUser.trangthai || '').toLowerCase() === 'active'
        };

        res.status(201).json({ message: 'Tạo người dùng thành công.', user: mapped });
    } catch (err) {
        console.error('Failed to create user:', err);
        res.status(500).json({ message: 'Lỗi server khi tạo người dùng.' });
    }
};

// GET /api/admin/users/stats - return counts by role and status
exports.userStats = async (req, res) => {
    try {
        const users = await User.findAll({ attributes: ['vaitro', 'trangthai'] });
        const stats = {
            total: users.length,
            byRole: {},
            byStatus: {}
        };
        users.forEach(u => {
            const role = String(u.vaitro || 'unknown');
            const status = (u.trangthai || 'Unknown');
            stats.byRole[role] = (stats.byRole[role] || 0) + 1;
            stats.byStatus[status] = (stats.byStatus[status] || 0) + 1;
        });
        // map role numbers to labels for convenience
        const roleLabels = { '1': 'Student', '2': 'Teacher', '3': 'Admin' };
        const byRoleLabeled = {};
        Object.keys(stats.byRole).forEach(k => {
            byRoleLabeled[roleLabels[k] || `Role_${k}`] = stats.byRole[k];
        });
        // also include total number of courses created by users who are teachers (vaitro = 2)
        // Use explicit teacher ID lookup to avoid subtle JOIN alias/typing issues
        let totalCourses = 0;
        try {
            const teachers = await User.findAll({ where: { vaitro: 2 }, attributes: ['manguoidung'] });
            const teacherIds = teachers.map(t => t.manguoidung).filter(Boolean);
            if (teacherIds.length > 0) {
                totalCourses = await KhoaHoc.count({ where: { manguoidung: teacherIds } });
            } else {
                totalCourses = 0;
            }
        } catch (e) {
            console.error('Failed to compute totalCourses by teacher IDs:', e);
            totalCourses = 0;
        }
        res.json({ total: stats.total, totalCourses, byRole: byRoleLabeled, byStatus: stats.byStatus });
    } catch (err) {
        console.error('Failed to compute user stats:', err);
        res.status(500).json({ message: 'Lỗi server khi tính thống kê.' });
    }
};

// GET /api/admin/users/stats/export - export CSV of stats
exports.exportUserStats = async (req, res) => {
    try {
        // Support query params: fields (comma separated), role, status, includeAdmins
        const { fields, role, status, includeAdmins } = req.query;
        // Allowed exportable fields (exclude sensitive fields like 'matkhau')
        const allowedFields = ['manguoidung', 'hoten', 'email', 'sodienthoai', 'avatar', 'vaitro', 'trangthai', 'ngaytao', 'ngaycapnhat', 'coursesCreated', 'coursesEnrolled'];
        let selectFields = allowedFields;
        if (fields) {
            const requested = String(fields).split(',').map(s => s.trim()).filter(Boolean);
            selectFields = requested.filter(f => allowedFields.includes(f));
            if (selectFields.length === 0) selectFields = allowedFields;
        }

        // Build where clause based on optional filters
        const where = {};
        // If role filter provided, respect it. Otherwise, by default exclude admin accounts (vaitro = 3)
        const includeAdminsFlag = String(includeAdmins).toLowerCase() === 'true';
        if (role) {
            where.vaitro = role;
        } else if (!includeAdminsFlag) {
            where.vaitro = { [Op.ne]: 3 };
        }
        if (status) where.trangthai = status;

        // Ensure we always fetch vaitro so we can apply teacher/student logic for columns
        const ensureFields = Array.from(new Set([...selectFields, 'vaitro', 'manguoidung']));
        const users = await User.findAll({ attributes: ensureFields, where });

        // Map role numbers to Vietnamese labels and build CSV header/rows
        const roleLabels = { '1': 'Học viên', '2': 'Giáo viên', '3': 'Quản trị' };

        // Friendly header names (Vietnamese)
        const headerMap = {
            manguoidung: 'Mã người dùng',
            hoten: 'Họ tên',
            email: 'Email',
            sodienthoai: 'SĐT',
            avatar: 'Avatar',
            vaitro: 'Quyền',
            trangthai: 'Trạng thái',
            ngaytao: 'Ngày tạo',
            ngaycapnhat: 'Ngày cập nhật',
            coursesCreated: 'Số khóa học đã tạo',
            coursesEnrolled: 'Số khóa học tham gia'
        };

        const header = selectFields.map(f => headerMap[f] || f);

        // For performance, prepare counts map for users when course fields requested
        const needCoursesCreated = selectFields.includes('coursesCreated');
        const needCoursesEnrolled = selectFields.includes('coursesEnrolled');

        const userCourseCounts = {};
        if (needCoursesCreated || needCoursesEnrolled) {
            // For each user, compute counts
            for (const u of users) {
                const uid = u.manguoidung;
                const role = String(u.vaitro || '');
                let created = 0;
                let enrolled = 0;
                try {
                    // courses created (KhoaHoc.manguoidung)
                    if (needCoursesCreated) {
                        created = await KhoaHoc.count({ where: { manguoidung: uid } });
                    }
                    // courses enrolled (Enrollment.manguoidung)
                    if (needCoursesEnrolled) {
                        enrolled = await Enrollment.count({ where: { manguoidung: uid } });
                    }
                } catch (e) {
                    console.warn('Failed to compute course counts for user', uid, e);
                }
                userCourseCounts[uid] = { created, enrolled, role };
            }
        }

        const rows = users.map(u => selectFields.map(f => {
            // special handling for synthetic fields
            if (f === 'coursesCreated') {
                const meta = userCourseCounts[u.manguoidung] || { created: 0, role: String(u.vaitro || '') };
                // if user is a student (1), leave coursesCreated blank
                if (String(meta.role) === '1') return '';
                return meta.created != null ? meta.created : '';
            }
            if (f === 'coursesEnrolled') {
                const meta = userCourseCounts[u.manguoidung] || { enrolled: 0, role: String(u.vaitro || '') };
                // if user is a teacher (2), leave coursesEnrolled blank
                if (String(meta.role) === '2') return '';
                return meta.enrolled != null ? meta.enrolled : '';
            }

            let val = u[f];
            if (f === 'vaitro') {
                val = roleLabels[String(u.vaitro)] || 'Unknown';
            }
            if (f === 'ngaytao' && val && val.toISOString) {
                val = (new Date(val)).toISOString();
            }
            return val || '';
        }));

        const csvLines = [header.join(',')].concat(rows.map(r => r.map(field => `"${String(field || '').replace(/"/g, '""')}"`).join(',')));
        const csv = '\uFEFF' + csvLines.join('\n'); // prepend BOM so Excel reads UTF-8 with dấu correctly
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="user_stats.csv"');
        res.send(csv);
    } catch (err) {
        console.error('Failed to export user stats:', err);
        res.status(500).json({ message: 'Lỗi server khi xuất file thống kê.' });
    }
};
