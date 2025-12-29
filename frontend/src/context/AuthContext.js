import React, { createContext, useState, useContext, useEffect } from 'react';

const AuthContext = createContext();

// External notifier registered by the AuthProvider so non-react modules can notify
let externalNotifier = null;
export const registerExternalNotifier = (fn) => {
    externalNotifier = fn;
};
export const notifyExternal = (payload) => {
    if (externalNotifier) {
        try {
            externalNotifier(payload);
            return;
        } catch (e) {
            // fall through to fallback
        }
    }
    // fallback: store notification in localStorage for provider to pick up
    try {
        localStorage.setItem('app_notification', JSON.stringify(payload));
        // dispatch custom event so in-page listeners (same tab) also pick it up
        dispatchAppNotification(payload);
    } catch (e) { }
};
// Also dispatch a custom event so in-page listeners can react immediately
const dispatchAppNotification = (payload) => {
    try {
        const ev = new CustomEvent('app_notification', { detail: payload });
        window.dispatchEvent(ev);
    } catch (e) { }
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(null);
    const [loading, setLoading] = useState(true);
    const [notification, setNotification] = useState(null);

    // Load token from localStorage on mount
    useEffect(() => {
        const savedToken = localStorage.getItem('token');
        const savedUser = localStorage.getItem('user');
        if (savedToken && savedUser) {
            setToken(savedToken);
            setUser(JSON.parse(savedUser));
        }

        // If any notification was stored by fallback, show it and remove
        try {
            const pending = localStorage.getItem('app_notification');
            if (pending) {
                setNotification(JSON.parse(pending));
                localStorage.removeItem('app_notification');
            }
        } catch (e) { }

        setLoading(false);
    }, []);

    // Register the notifier so non-React modules can trigger notifications
    useEffect(() => {
        registerExternalNotifier((payload) => {
            setNotification(payload);
        });
        return () => registerExternalNotifier(null);
    }, []);

    // Listen for storage events (other windows or fallback) and a custom event so
    // notifyExternal can signal the provider even if externalNotifier wasn't set.
    useEffect(() => {
        const onStorage = (e) => {
            if (e.key === 'app_notification' && e.newValue) {
                try {
                    const p = JSON.parse(e.newValue);
                    setNotification(p);
                    localStorage.removeItem('app_notification');
                } catch (err) { }
            }
        };
        const onCustom = (ev) => {
            try {
                const p = ev.detail;
                if (p) setNotification(p);
            } catch (err) { }
        };
        window.addEventListener('storage', onStorage);
        window.addEventListener('app_notification', onCustom);
        return () => {
            window.removeEventListener('storage', onStorage);
            window.removeEventListener('app_notification', onCustom);
        };
    }, []);

    // Auto-dismiss non-session notifications after 2 seconds
    useEffect(() => {
        if (!notification) return;
        if (notification.requireLogin) return; // do not auto-dismiss session-expired notices
        const t = setTimeout(() => setNotification(null), 2000);
        return () => clearTimeout(t);
    }, [notification]);

    // If a session-expired notification appears, automatically logout and redirect to login
    useEffect(() => {
        if (!notification) return;
        if (notification.requireLogin) {
            // perform logout and navigate user to login immediately so the form is visible
            try {
                logout();
            } catch (e) { }
            try {
                // use full navigation to ensure it works outside router context
                window.location.href = '/login';
            } catch (e) { }
        }
    }, [notification]);

    const login = (user, token) => {
        setUser(user);
        setToken(token);
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
    };

    const logout = () => {
        setUser(null);
        setToken(null);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
    };

    const isAuthenticated = !!token && !!user;

    const clearNotification = () => setNotification(null);

    return (
        <AuthContext.Provider value={{ user, token, loading, login, logout, isAuthenticated, notification, setNotification, clearNotification }}>
            {/* Notification banner */}
            {notification && (
                <div style={{ position: 'fixed', top: 12, left: '50%', transform: 'translateX(-50%)', zIndex: 9999, minWidth: 320, maxWidth: '90%', boxShadow: '0 2px 8px rgba(0,0,0,0.2)' }}>
                    <div style={{ background: '#fff', borderRadius: 6, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12, border: '1px solid #e5e7eb' }}>
                        <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 600, marginBottom: 4 }}>{notification.title || 'Thông báo'}</div>
                            <div style={{ fontSize: 14 }}>{notification.message}</div>
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                            {notification.requireLogin ? (
                                // For session-expired notifications: both buttons perform logout + redirect
                                <>
                                    <button onClick={() => { logout(); setNotification(null); window.location.href = '/login'; }} style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: 4, cursor: 'pointer' }}>OK</button>
                                </>
                            ) : (
                                <button onClick={() => setNotification(null)} style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: 4, cursor: 'pointer' }}>OK</button>
                            )}
                        </div>
                    </div>
                </div>
            )}
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within AuthProvider');
    }
    return context;
};
