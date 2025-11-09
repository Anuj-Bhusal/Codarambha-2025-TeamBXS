import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { getReports, getDonations } from './services/api';
import Home from './components/Home';
import Login from './components/Login';
import ReportForm from './components/ReportForm';
import DonorDashboard from './components/DonorDashboard';
import AdminDashboard from './components/AdminDashboard';
import MyDonations from './components/MyDonations';
import MyReports from './components/MyReports';
import './App.css';

// Protected Route Component
function ProtectedRoute({ children, requireAuth = false, requireRole = null }) {
  const { isAuthenticated, user } = useAuth();

  if (requireAuth && !isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requireRole && user?.role !== requireRole) {
    return <Navigate to="/" replace />;
  }

  return children;
}

// Navigation Component
function Navigation() {
  const { isAuthenticated, user, logout, isDonor, isAdmin, isVictim } = useAuth();
  const [donationCount, setDonationCount] = useState(0);

  useEffect(() => {
    // Fetch donation count for victims
    const fetchDonationCount = async () => {
      if (isAuthenticated && (isVictim || isAdmin) && user) {
        try {
          const [reportsRes, donationsRes] = await Promise.all([
            getReports(false),
            getDonations()
          ]);
          
          // Filter reports by current user
          const myReports = reportsRes.data.filter(r => r.user_id === user.id);
          const myReportIds = myReports.map(r => r.id);
          
          // Count donations for user's reports
          const myDonations = donationsRes.data.filter(d => myReportIds.includes(d.report_id));
          setDonationCount(myDonations.length);
        } catch (error) {
          console.error('Error fetching donation count:', error);
        }
      }
    };

    fetchDonationCount();
    
    // Refresh count every 30 seconds
    const interval = setInterval(fetchDonationCount, 30000);
    return () => clearInterval(interval);
  }, [isAuthenticated, isVictim, isAdmin, user]);

  const handleLogout = () => {
    logout();
    window.location.href = '/';
  };

  return (
    <nav className="navbar">
      <div className="nav-container">
        <Link to="/" className="nav-logo">
          🌍 Disaster Relief Platform
        </Link>
        <ul className="nav-menu">
          <li className="nav-item">
            <Link to="/" className="nav-link">Home</Link>
          </li>
          {isAuthenticated ? (
            <>
              <li className="nav-item">
                <Link to="/report" className="nav-link">Report Disaster</Link>
              </li>
              <li className="nav-item">
                <Link to="/donate" className="nav-link">Donate</Link>
              </li>
              {isDonor && (
                <li className="nav-item">
                  <Link to="/my-donations" className="nav-link">My Donations</Link>
                </li>
              )}
              {(isVictim || isAdmin) && (
                <li className="nav-item">
                  <Link to="/my-reports" className="nav-link" style={{ position: 'relative' }}>
                    My Reports
                    {donationCount > 0 && (
                      <span style={{
                        position: 'absolute',
                        top: '-8px',
                        right: '-12px',
                        background: '#ef4444',
                        color: 'white',
                        borderRadius: '9999px',
                        width: '20px',
                        height: '20px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        border: '2px solid #1f2937',
                        animation: 'pulse 2s infinite'
                      }}>
                        {donationCount > 9 ? '9+' : donationCount}
                      </span>
                    )}
                  </Link>
                </li>
              )}
              {isAdmin && (
                <li className="nav-item">
                  <Link to="/admin" className="nav-link">Admin</Link>
                </li>
              )}
              <li className="nav-item">
                <span className="nav-link" style={{ cursor: 'default', color: '#C4D82E' }}>
                  👤 {user.name}
                </span>
              </li>
              <li className="nav-item">
                <button 
                  onClick={handleLogout}
                  className="nav-link"
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#d1d5db',
                    fontSize: 'inherit',
                    padding: 0
                  }}
                >
                  Logout
                </button>
              </li>
            </>
          ) : (
            <>
              <li className="nav-item">
                <Link to="/report" className="nav-link">Report Disaster</Link>
              </li>
              <li className="nav-item">
                <Link to="/donate" className="nav-link">Donate</Link>
              </li>
              <li className="nav-item">
                <Link to="/login" className="nav-link" style={{ color: '#C4D82E', fontWeight: '600' }}>
                  Login
                </Link>
              </li>
            </>
          )}
        </ul>
      </div>
    </nav>
  );
}

function AppContent() {
  return (
    <div className="App">
      <Navigation />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/report" element={<ReportForm />} />
        <Route path="/donate" element={<DonorDashboard />} />
        <Route 
          path="/my-donations" 
          element={
            <ProtectedRoute requireAuth={true}>
              <MyDonations />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/my-reports" 
          element={
            <ProtectedRoute requireAuth={true}>
              <MyReports />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/admin" 
          element={
            <ProtectedRoute requireAuth={true} requireRole="admin">
              <AdminDashboard />
            </ProtectedRoute>
          } 
        />
      </Routes>
    </div>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}

export default App;
