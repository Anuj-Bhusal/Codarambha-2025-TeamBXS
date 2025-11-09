import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, DEMO_ACCOUNTS } from '../context/AuthContext';

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    const result = login(formData.email, formData.password);

    if (result.success) {
      // Redirect based on role
      if (result.user.role === 'admin') {
        navigate('/admin');
      } else if (result.user.role === 'donor') {
        navigate('/donate');
      } else if (result.user.role === 'victim') {
        navigate('/report');
      } else {
        navigate('/');
      }
    } else {
      setError(result.message);
    }
  };

  const quickLogin = (accountKey) => {
    const account = DEMO_ACCOUNTS[accountKey];
    setFormData({
      email: account.email,
      password: account.password
    });
  };

  return (
    <div className="container">
      <div className="form-container" style={{ maxWidth: '500px' }}>
        <h2>🔐 Login</h2>
        <p style={{ color: '#6b7280', marginBottom: '1.5rem' }}>
          Sign in to access your account
        </p>

        {error && (
          <div className="alert alert-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              placeholder="Enter your email"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              placeholder="Enter your password"
            />
          </div>

          <button type="submit">
            Login
          </button>
        </form>

        {/* Demo Accounts Section */}
        <div style={{
          marginTop: '2rem',
          padding: '1.5rem',
          backgroundColor: '#f3f4f6',
          borderRadius: '0.5rem'
        }}>
          <h3 style={{ fontSize: '1rem', marginBottom: '1rem', color: '#1f2937' }}>
            📝 Demo Accounts (Quick Login)
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <button
              type="button"
              onClick={() => quickLogin('admin')}
              style={{
                padding: '0.75rem',
                backgroundColor: '#3b82f6',
                color: 'white',
                border: 'none',
                borderRadius: '0.375rem',
                cursor: 'pointer',
                fontSize: '0.875rem'
              }}
            >
              👨‍💼 Admin - admin@disasterrelief.org / admin123
            </button>

            <button
              type="button"
              onClick={() => quickLogin('donor')}
              style={{
                padding: '0.75rem',
                backgroundColor: '#10b981',
                color: 'white',
                border: 'none',
                borderRadius: '0.375rem',
                cursor: 'pointer',
                fontSize: '0.875rem'
              }}
            >
              💚 Donor - sarah.johnson@donor.org / donor123
            </button>

            <button
              type="button"
              onClick={() => quickLogin('donor2')}
              style={{
                padding: '0.75rem',
                backgroundColor: '#10b981',
                color: 'white',
                border: 'none',
                borderRadius: '0.375rem',
                cursor: 'pointer',
                fontSize: '0.875rem'
              }}
            >
              💚 Donor 2 - michael.chen@donor.org / donor123
            </button>

            <button
              type="button"
              onClick={() => quickLogin('victim')}
              style={{
                padding: '0.75rem',
                backgroundColor: '#f59e0b',
                color: 'white',
                border: 'none',
                borderRadius: '0.375rem',
                cursor: 'pointer',
                fontSize: '0.875rem'
              }}
            >
              📢 Victim - john.doe@victim.org / victim123
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
