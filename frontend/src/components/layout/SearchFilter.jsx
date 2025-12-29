// File: frontend/src/components/common/SearchBarAndFilter.jsx
import React, { useState } from 'react';
import { FaSearch, FaFilter } from 'react-icons/fa';
import '../../styles/SearchFilter.css'; // Sẽ tạo file này

const SearchBarAndFilter = ({ onSearch, onFilterChange, teachers = [] }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [teacher, setTeacher] = useState('');
    const [level, setLevel] = useState('');

    // Cấp độ khóa học
    const levels = ['Sơ cấp', 'Trung cấp', 'Nâng cao'];

    const handleSearch = () => {
        onSearch(searchTerm);
    };

    const handleFilterChange = () => {
        onFilterChange({ teacher, level });
    };

    return (
        <div className="filter-container">

            {/* 1. THANH TÌM KIẾM CHÍNH */}
            <div className="main-search-bar">
                <input
                    type="text"
                    placeholder="Search for courses by name or keyword..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="search-input-main"
                />
                <button onClick={handleSearch} className="search-button-main">
                    <FaSearch /> Search
                </button>
            </div>

            {/* 2. KHU VỰC BỘ LỌC */}
            <div className="filter-group-wrapper">
                <FaFilter className="filter-icon" />
                <span className="filter-label">Filter:</span>

                {/* Bộ lọc Giáo viên */}
                <div className="filter-group">
                    <label>Teacher:</label>
                    <select value={teacher} onChange={(e) => setTeacher(e.target.value)}>
                        <option value="">All</option>
                        {teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                </div>

                {/* Bộ lọc Cấp độ */}
                <div className="filter-group">
                    {/* <label>Level:</label>
                    <select value={level} onChange={(e) => setLevel(e.target.value)}>
                        <option value="">All</option>
                        {levels.map(lvl => <option key={lvl} value={lvl}>{lvl}</option>)}
                    </select> */}
                </div>

                {/* Nút Áp dụng (Tùy chọn, hoặc áp dụng ngay khi thay đổi) */}
                {/* <button onClick={handleFilterChange} className="apply-filter-btn">
                    Apply
                </button> */}
            </div>
        </div>
    );
};

export default SearchBarAndFilter;