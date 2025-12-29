import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';

const Register = () => {
    const navigate = useNavigate();
    const { login } = useAuth();
    const [formData, setFormData] = useState({
        hoten: '',
        email: '',
        password: '',
    });
    const [isLoading, setIsLoading] = useState(false);

    const { hoten, email, password } = formData;

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const response = await axios.post('http://localhost:5000/api/auth/register', {
                hoten,
                email,
                password
            });

            // Auto-login: backend returns token on successful register
            if (response.data?.token) {
                login(response.data.user, response.data.token);
                toast.success('✅ Registration successful! You are now logged in.');
                navigate('/');
                return;
            }
            toast.success(response.data?.message || "✅ Registration successful.", { autoClose: 2000 });

        } catch (err) {
            const errorMessage = err.response?.data?.message || 'Registration failed. Please try again.';
            toast.error(`❌ Error: ${errorMessage}`, {
                autoClose: 2000,
            });
            console.error('Lỗi đăng ký:', err);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card">
                <h2>Create a new account</h2>

                <form onSubmit={handleSubmit}>

                    <div className="form-group">
                        <label htmlFor="hoten">Full Name</label>
                        <input
                            type="text"
                            id="hoten"
                            name="hoten"
                            value={hoten}
                            onChange={handleChange}
                            placeholder="Enter your full name"
                            required
                            disabled={isLoading}
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="email">Email</label>
                        <input
                            type="email"
                            id="email"
                            name="email"
                            value={email}
                            onChange={handleChange}
                            placeholder="Enter your email"
                            required
                            disabled={isLoading}
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="password">Password</label>
                        <input
                            type="password"
                            id="password"
                            name="password"
                            value={password}
                            onChange={handleChange}
                            placeholder="Enter a password (min 6 characters)"
                            required
                            minLength="6"
                            disabled={isLoading}
                        />
                    </div>

                    <button type="submit" className="btn-auth-primary" disabled={isLoading}>
                        {isLoading ? 'Processing...' : 'Register'}
                    </button>
                </form>

                <p className="auth-footer">
                    Already have an account? <Link to="/login">Login</Link>
                </p>
            </div>
        </div>
    );
};

export default Register;