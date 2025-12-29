// File: frontend/src/components/layout/Footer.jsx

import React from 'react';
import { Link } from 'react-router-dom';
// Giả định bạn đã import/link file CSS tương ứng
import '../../styles/Footer.css';
// Bạn có thể cần cài đặt gói icons như react-icons (npm install react-icons)
import { FaFacebookF, FaTwitter, FaLinkedinIn, FaYoutube } from 'react-icons/fa';

const Footer = () => {
    return (
        <footer className="footer">
            <div className="footer-content">

                {/* 1. Phần Logo & Giới thiệu */}
                <div className="footer-section about">
                    <h1 className="footer-logo">VietLearning</h1>
                    <p>
                        Providing high-quality courses to help you improve knowledge and skills flexibly and effectively.
                    </p>
                    <div className="social-links">
                        <a href="https://facebook.com" target="_blank" rel="noopener noreferrer"><FaFacebookF /></a>
                        <a href="https://twitter.com" target="_blank" rel="noopener noreferrer"><FaTwitter /></a>
                        <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer"><FaLinkedinIn /></a>
                        <a href="https://youtube.com" target="_blank" rel="noopener noreferrer"><FaYoutube /></a>
                    </div>
                </div>

                {/* 2. Phần Liên kết nhanh */}
                <div className="footer-section links">
                    <h2>Quick Links</h2>
                    <ul>
                        <li><Link to="/about">About Us</Link></li>
                        <li><Link to="/courses">Courses</Link></li>
                        <li><Link to="/contact">Contact</Link></li>
                        <li><Link to="/policy">Privacy Policy</Link></li>
                    </ul>
                </div>

                {/* 3. Phần Liên hệ */}
                <div className="footer-section contact">
                    <h2>Contact Info</h2>
                    <p>
                        <i className="fas fa-map-marker-alt"></i> Tra Vinh, Vietnam
                    </p>
                    <p>
                        <i className="fas fa-phone"></i> +84 123 456 789
                    </p>
                    <p>
                        <i className="fas fa-envelope"></i> support@vietlearning.vn
                    </p>
                </div>
            </div>

            {/* Phần Bản quyền */}
            <div className="footer-bottom">
                &copy; {new Date().getFullYear()} VietLearning | All rights reserved.
            </div>
        </footer>
    );
};

export default Footer;