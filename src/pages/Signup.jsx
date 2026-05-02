import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getStorageData, setStorageData, generateId } from '../utils/localStorage';

const Signup = () => {
    const [formData, setFormData] = useState({
        username: '',
        fullName: '',
        password: '',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + Math.random(),
        bio: ''
    });
    const [error, setError] = useState('');
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSignup = (e) => {
        e.preventDefault();
        if (!formData.username || !formData.fullName || !formData.password) {
            setError('Please fill in all required fields');
            return;
        }

        const users = getStorageData('users', []);
        const existingUser = users.find(u => u.username === formData.username);

        if (existingUser) {
            setError('Username already taken');
            return;
        }

        const newUser = {
            id: generateId(),
            ...formData,
            joinDate: new Date().toISOString()
        };

        setStorageData('users', [...users, newUser]);

        const { password: _, ...userSession } = newUser;
        login(userSession);
        navigate('/');
    };

    return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', padding: '1rem' }}>
            <div className="card" style={{ padding: '2rem', width: '100%', maxWidth: '400px' }}>
                <h1 style={{ textAlign: 'center', color: 'var(--primary)', marginBottom: '0.5rem' }}>InstaClone</h1>
                <p style={{ textAlign: 'center', color: 'var(--text-secondary)', marginBottom: '1.5rem', fontWeight: '500' }}>
                    Sign up to see photos and videos from your friends.
                </p>
                {error && <div style={{ color: 'var(--error)', marginBottom: '1rem', textAlign: 'center' }}>{error}</div>}
                <form onSubmit={handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                    <input
                        type="text"
                        name="username"
                        className="input-field"
                        placeholder="Username *"
                        value={formData.username}
                        onChange={handleChange}
                        required
                    />
                    <input
                        type="text"
                        name="fullName"
                        className="input-field"
                        placeholder="Full Name *"
                        value={formData.fullName}
                        onChange={handleChange}
                        required
                    />
                    <input
                        type="password"
                        name="password"
                        className="input-field"
                        placeholder="Password *"
                        value={formData.password}
                        onChange={handleChange}
                        required
                    />
                    <button type="submit" className="btn-primary" style={{ marginTop: '0.5rem' }}>Sign Up</button>
                </form>
                <div style={{ textAlign: 'center', marginTop: '1.5rem', color: 'var(--text-secondary)' }}>
                    Have an account? <Link to="/login">Log in</Link>
                </div>
            </div>
        </div>
    );
};

export default Signup;
