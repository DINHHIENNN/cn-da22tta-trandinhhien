import React, { useEffect, useState } from 'react';
import { getMyStats, getCourseStats } from '../../services/teacherService';
import { toast } from 'react-toastify';
import '../../styles/TeacherStats.css';
const Stats = () => {
    const [stats, setStats] = useState(null);
    const [courseDetail, setCourseDetail] = useState(null);
    const [selectedCourse, setSelectedCourse] = useState('');
    const [courses, setCourses] = useState([]);

    useEffect(() => {
        (async () => {
            try {
                const s = await getMyStats();
                console.log('[Stats.jsx] myStats response =', s);
                setStats(s);
                setCourses(s.courses || []);
                // do not auto-select a course — keep table empty until user chooses
            } catch (e) {
                console.error('Failed to load teacher stats', e);
                toast.error('Failed to load teacher statistics');
            }
        })();
    }, []);

    const loadCourse = async (makhoahoc) => {
        try {
            const c = await getCourseStats(makhoahoc);
            setCourseDetail(c);
        } catch (e) {
            console.error('Failed to load course stats', e);
            toast.error('Failed to load course statistics');
        }
    };

    const exportCourseCSV = (course) => {
        if (!course) return;
        const headers = ['Mã học viên', 'Họ tên', 'Email', 'Tiến trình (%)'];
        const rows = (course.students || []).map(s => [s.manguoidung, s.hoten, s.email || '', s.percent]);
        const csv = [headers, ...rows].map(r => r.map(cell => '"' + String(cell).replace(/"/g, '""') + '"').join(',')).join('\n');
        const bom = '\uFEFF';
        const blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const safe = (course.tenkhoahoc || course.makhoahoc || 'course').toString().replace(/[\\/:*?"<>|]+/g, '_').trim().replace(/\s+/g, '_');
        const name = `${safe}_students.csv`;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="teacher-stats">
            <h2>Teacher Statistics</h2>
            {!stats && <div>Loading...</div>}
            {stats && (
                <div>
                    <div style={{ display: 'flex', gap: 16 }}>
                        <div>
                            <div>Total Courses</div>
                            <div>{stats.totalCourses}</div>
                        </div>
                        <div>
                            <div>Total Lessons</div>
                            <div>{stats.totalLessons}</div>
                        </div>
                        <div>
                            <div>Total Enrollments</div>
                            <div>{stats.totalEnrollments}</div>
                        </div>
                        <div>
                            <div>Unique Students</div>
                            <div>{stats.uniqueStudents}</div>
                        </div>
                    </div>

                    {/* Overall students table hidden by default. Select a course below to see per-course progress. */}
                </div>
            )}

            <div style={{ marginTop: 24 }}>
                <h3>Course Details</h3>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <select value={selectedCourse} onChange={(e) => setSelectedCourse(e.target.value)}>
                        <option value="">-- Select course --</option>
                        {courses.map(c => (<option key={c.makhoahoc} value={c.makhoahoc}>{c.makhoahoc} - {c.tenkhoahoc}</option>))}
                    </select>
                    <button className="btn-primary" onClick={() => loadCourse(selectedCourse)} disabled={!selectedCourse}>View</button>
                    <button className="btn-primary" style={{ marginLeft: 8 }} onClick={() => exportCourseCSV(courseDetail)} disabled={!courseDetail}>Export</button>
                </div>
                {courseDetail && (
                    <div style={{ marginTop: 12 }}>
                        <div>Total Lessons: {courseDetail.totalLessons}</div>
                        <div>Total Students: {courseDetail.totalStudents}</div>
                        <div>Completed: {courseDetail.completed} | Not Completed: {courseDetail.notCompleted}</div>
                        <h4 style={{ marginTop: 8 }}>Student List</h4>
                        <table className="admin-users-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Full Name</th>
                                    <th>Progress (%)</th>
                                </tr>
                            </thead>
                            <tbody>
                                {courseDetail.students.map(st => (
                                    <tr key={st.manguoidung}>
                                        <td>{st.manguoidung}</td>
                                        <td>{st.hoten}</td>
                                        <td>{st.percent}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Stats;
