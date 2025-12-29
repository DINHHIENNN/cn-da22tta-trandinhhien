import React, { useState, useEffect } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { FaUserCircle, FaChevronDown } from "react-icons/fa";
import { useAuth } from "../../context/AuthContext";
import Logo from "../../assets/images/light-bulb.png";
import Notifications from './Notifications';
import "../../styles/Navbar.css";

const Navbar = () => {
    const navigate = useNavigate();
    const { isAuthenticated, user, logout } = useAuth();
    const [showDropdown, setShowDropdown] = useState(false);
    const [loginPrompt, setLoginPrompt] = useState(null);
    const [navConfirm, setNavConfirm] = useState({ show: false, path: null });

    useEffect(() => {
        const handleStorage = (e) => {
            if (e.key === 'app_notification' && e.newValue) {
                try {
                    const p = JSON.parse(e.newValue);
                    if (p && p.requireLogin) {
                        setLoginPrompt(p);
                        localStorage.removeItem('app_notification');
                    }
                } catch (err) { }
            }
        };
        const handleCustom = (ev) => {
            try {
                const p = ev.detail;
                if (p && p.requireLogin) setLoginPrompt(p);
            } catch (err) { }
        };
        window.addEventListener('storage', handleStorage);
        window.addEventListener('app_notification', handleCustom);
        return () => {
            window.removeEventListener('storage', handleStorage);
            window.removeEventListener('app_notification', handleCustom);
        };
    }, []);

    const handleLogout = () => {
        logout();
        setShowDropdown(false);
        navigate('/login');
    };

    const handleNavClick = async (e, path) => {
        const ap = window.__assignmentInProgress;
        if (ap && ap.isActive) {
            e.preventDefault();
            setNavConfirm({ show: true, path });
            return;
        }
        e.preventDefault();
        navigate(path);
    };

    const confirmNav = async (confirm) => {
        if (!confirm) {
            setNavConfirm({ show: false, path: null });
            return;
        }
        const path = navConfirm.path || '/';
        setNavConfirm({ show: false, path: null });
        try {
            const ap = window.__assignmentInProgress;
            if (ap && ap.submitNow) {
                await ap.submitNow(true);
            }
        } catch (e) {
            console.error('Submission on navigate failed', e);
        }
        navigate(path);
    };

    return (
        <nav className="navbar">
            <div className="nav-left">
                <Link to="/" className="logo-brand" onClick={(e) => handleNavClick(e, '/')}>
                    <img src={Logo} alt="logo" className="logo-icon" />
                    VietLearning
                </Link>
            </div>

            {/* Session-expired notification handled globally by AuthProvider; no inline banner here */}

            {/* Right side: move nav links, user menu and notifications here (logo stays left) */}
            <div className="nav-right">
                <ul className="nav-links">
                    <li>
                        <NavLink
                            to="/"
                            onClick={(e) => handleNavClick(e, '/')}
                            className={({ isActive }) => isActive ? "active" : ""}
                            end
                            >
                                Home
                            </NavLink>
                    </li>

                    <li>
                        <NavLink
                            to="/courses"
                            onClick={(e) => handleNavClick(e, '/courses')}
                            className={({ isActive }) => isActive ? "active" : ""}
                        >
                            Courses
                        </NavLink>
                    </li>

                    {isAuthenticated && (
                        <li>
                            <NavLink
                                to="/my-learning"
                                onClick={(e) => handleNavClick(e, '/my-learning')}
                                className={({ isActive }) => isActive ? "active" : ""}
                            >
                                My Courses
                            </NavLink>
                        </li>
                    )}

                    {isAuthenticated && ((): any => {
                        const r = user?.role;
                        if (r == null) return false;
                        if (typeof r === 'number') return r === 2 || r === 3;
                        if (typeof r === 'string') {
                            const lower = r.toLowerCase();
                            return lower.includes('teacher') || lower.includes('admin') || ['2', '3'].includes(r);
                        }
                        return false;
                    })() && (
                            <li>
                                <NavLink
                                    to="/teacher/courses"
                                    onClick={(e) => handleNavClick(e, '/teacher/courses')}
                                    className={({ isActive }) => isActive ? "active" : ""}
                                >
                                    Teaching
                                </NavLink>
                            </li>
                        )}
                    {isAuthenticated && ((): any => {
                        const r = user?.role;
                        if (r == null) return false;
                        if (typeof r === 'number') return r === 2 || r === 3;
                        if (typeof r === 'string') {
                            const lower = r.toLowerCase();
                            return lower.includes('teacher') || lower.includes('admin') || ['2', '3'].includes(r);
                        }
                        return false;
                    })() && (
                            <li>
                                <NavLink
                                    to="/teacher/stats"
                                    onClick={(e) => handleNavClick(e, '/teacher/stats')}
                                    className={({ isActive }) => isActive ? "active" : ""}
                                >
                                    Stats
                                </NavLink>
                            </li>
                        )}

                    {isAuthenticated && ((): any => {
                        const r = user?.role;
                        if (r == null) return false;
                        if (typeof r === 'number') return r === 3;
                        if (typeof r === 'string') return r.toLowerCase().includes('admin') || r === '3';
                        return false;
                    })() && (
                            <li>
                                <NavLink
                                    to="/admin/users"
                                    onClick={(e) => handleNavClick(e, '/admin/users')}
                                    className={({ isActive }) => isActive ? "active" : ""}
                                >
                                    Admin
                                </NavLink>
                            </li>
                        )}

                    {!isAuthenticated ? (
                        <>
                            <li>
                                <NavLink
                                    to="/login"
                                    onClick={(e) => handleNavClick(e, '/login')}
                                    className={({ isActive }) => isActive ? "active" : ""}
                                >
                                    Login
                                </NavLink>
                            </li>

                            <li>
                                <NavLink
                                    to="/register"
                                    onClick={(e) => handleNavClick(e, '/register')}
                                    className={({ isActive }) => isActive ? "active" : ""}
                                >
                                    Register
                                </NavLink>
                            </li>
                        </>
                    ) : (
                        <li className="user-menu">
                            <div
                                className="user-profile"
                                onClick={() => setShowDropdown(!showDropdown)}
                            >
                                {user?.avatar ? (
                                    <img src={user.avatar} alt="avatar" className="user-avatar" />
                                ) : (
                                    <FaUserCircle className="user-avatar" />
                                )}
                                <span className="user-name">{user?.hoten || 'User'}</span>
                                <FaChevronDown className="chevron" />
                            </div>

                            {showDropdown && (
                                <div className="dropdown-menu">
                                    <button onClick={() => { setShowDropdown(false); navigate('/profile'); }} className="dropdown-item">
                                        Profile
                                    </button>
                                    <button onClick={handleLogout} className="dropdown-item">
                                        Logout
                                    </button>
                                </div>
                            )}
                        </li>
                    )}
                </ul>

                {/* Notifications bell */}
                {isAuthenticated && (
                    <div>
                        <Notifications />
                    </div>
                )}
            </div>

            {loginPrompt && (
                <div className="session-modal-backdrop">
                    <div className="session-modal">
                        <h4>{loginPrompt.title || 'Session'}</h4>
                        <p>{loginPrompt.message || 'Your session has expired. Please login again.'}</p>
                        <div className="session-modal-actions">
                            <button className="session-modal-btn" onClick={() => { setLoginPrompt(null); }}>Cancel</button>
                            <button className="session-modal-btn primary" onClick={() => { logout(); setLoginPrompt(null); navigate('/login'); }}>Login</button>
                        </div>
                    </div>
                </div>
            )}
            {navConfirm.show && (
                <div className="session-modal-backdrop">
                    <div className="session-modal">
                        <h4>Confirm Leave Page</h4>
                        <p>You have an assignment in progress. Do you want to submit before leaving?</p>
                        <div className="session-modal-actions">
                            <button className="session-modal-btn" onClick={() => confirmNav(false)}>Cancel</button>
                            <button className="session-modal-btn primary" onClick={() => confirmNav(true)}>Submit and Leave</button>
                        </div>
                    </div>
                </div>
            )}
        </nav>
    );
};

export default Navbar;
