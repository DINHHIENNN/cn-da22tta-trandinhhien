import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fetchCourses } from '../../services/courseService';
import SearchFilter from '../../components/layout/SearchFilter';
import '../../styles/Courses.css';
import { FaUserAlt } from 'react-icons/fa'; // Import Icon

// ----------------------------------------------------
// Logic Màu Ngẫu Nhiên (Giữ nguyên từ lần trước)
// ----------------------------------------------------
const CARD_COLORS = [
    '#D9F0FF', // Xanh da trời nhạt
    '#FFF5D9', // Vàng cam nhạt
    '#D9FFD9', // Xanh lá nhạt
    '#FFD9F5', // Hồng nhạt
    '#F5E6FF', // Tím nhạt
    '#FFE0E0', // Đỏ nhạt
];

const getRandomColor = () => {
    const randomIndex = Math.floor(Math.random() * CARD_COLORS.length);
    return CARD_COLORS[randomIndex];
};
// ----------------------------------------------------

const Courses = () => {
    const [courses, setCourses] = useState([]);
    const [filteredCourses, setFilteredCourses] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [teachers, setTeachers] = useState([]);
    const [filters, setFilters] = useState({ teacher: '', level: '' });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const applyFilters = (data, term, currentFilters) => {
        let result = data;

        // Lọc theo từ khóa
        const keyword = term.trim().toLowerCase();
        if (keyword) {
            result = result.filter((course) => {
                const name = (course.tenkhoahoc || '').toLowerCase();
                const desc = (course.mota || '').toLowerCase();
                const teacher = (course.NguoiTao?.hoten || course.manguoidung || '').toLowerCase();
                return name.includes(keyword) || desc.includes(keyword) || teacher.includes(keyword);
            });
        }

        // Lọc theo giáo viên
        if (currentFilters.teacher) {
            result = result.filter((course) => {
                const teacherId = course.manguoidung || course.NguoiTao?.manguoidung;
                console.log('Checking course:', course.tenkhoahoc, 'teacherId:', teacherId, 'filterTeacher:', currentFilters.teacher, 'match:', teacherId === currentFilters.teacher);
                return teacherId === currentFilters.teacher;
            });
        }

        // Lọc theo cấp độ (kiểm tra tên khóa học có chứa từ khóa cấp độ)
        if (currentFilters.level) {
            const levelKeyword = currentFilters.level.toLowerCase();
            result = result.filter((course) => {
                const name = (course.tenkhoahoc || '').toLowerCase();
                return name.includes(levelKeyword);
            });
        }

        return result;
    };

    const handleSearch = (term) => {
        setSearchTerm(term);
        setFilteredCourses(applyFilters(courses, term, filters));
    };

    const handleFilterChange = (newFilters) => {
        console.log('Filter change:', newFilters);
        console.log('Total courses:', courses.length);
        setFilters(newFilters);
        const filtered = applyFilters(courses, searchTerm, newFilters);
        console.log('Filtered courses:', filtered.length, filtered);
        setFilteredCourses(filtered);
    };

    useEffect(() => {
        const getCourses = async () => {
            console.log('--- BẮT ĐẦU GỌI API ---');
            try {
                const data = await fetchCourses();
                console.log('--- DỮ LIỆU TỪ API:', data);
                setCourses(data);
                setFilteredCourses(applyFilters(data, searchTerm, filters));

                // Trích xuất danh sách giáo viên duy nhất
                const uniqueTeachers = [];
                const teacherMap = new Map();
                data.forEach(course => {
                    const teacherId = course.manguoidung || course.NguoiTao?.manguoidung;
                    const teacherName = course.NguoiTao?.hoten || course.manguoidung || 'Không rõ';
                    if (teacherId && !teacherMap.has(teacherId)) {
                        teacherMap.set(teacherId, true);
                        uniqueTeachers.push({ id: teacherId, name: teacherName });
                    }
                });
                setTeachers(uniqueTeachers);
            } catch (err) {
                console.error('--- LỖI FETCHING:', err);
                setError('Không thể tải khóa học. Vui lòng kiểm tra console.');
            } finally {
                setLoading(false);
            }
        };

        getCourses();
    }, []);

    useEffect(() => {
        setFilteredCourses(applyFilters(courses, searchTerm, filters));
    }, [courses, searchTerm, filters]);

    if (loading) return <div className="course-container">Đang tải...</div>;
    if (error) return <div className="course-container">Lỗi: {error}</div>;

    // Hiển thị filtered nếu có bất kỳ filter nào đang active (search, teacher, level)
    const hasActiveFilters = searchTerm || filters.teacher || filters.level;
    const listToRender = hasActiveFilters ? filteredCourses : courses;

    return (
        <div className="page-courses-wrapper">
            <SearchFilter
                onSearch={handleSearch}
                onFilterChange={handleFilterChange}
                teachers={teachers}
            />

            <div className="course-container">
                <h1>Course list</h1>

                {listToRender.length === 0 ? (
                    <p>No courses available.</p>
                ) : (
                    <ul className="course-list">
                        {listToRender.map((course) => (
                            <li
                                key={course.makhoahoc}
                                className="course-card"
                                style={{ backgroundColor: getRandomColor() }}
                            >
                                <Link
                                    to={`/courses/${course.makhoahoc}`}
                                    className="card-content-link"
                                >
                                    <div className="course-card-content">
                                        <h2>{course.tenkhoahoc}</h2>
                                        <p>{course.mota}</p>
                                    </div>
                                </Link>

                                <div className="course-card-footer">
                                    <span className="course-instructor">
                                        <FaUserAlt className="instructor-icon" />
                                        Teacher: {course.NguoiTao?.hoten || course.manguoidung}
                                    </span>

                                    <Link
                                        to={`/courses/${course.makhoahoc}`}
                                        className="btn-detail"
                                    >

                                        See details
                                    </Link>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
};

export default Courses;