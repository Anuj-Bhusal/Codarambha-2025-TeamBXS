import React from 'react';
import { Link } from 'react-router-dom';

function Home() {
  return (
    <div className="home">
      <h1>🌍 AI-Powered Disaster Relief Platform</h1>
      <p>
        Connecting disaster victims with donors through intelligent severity analysis
      </p>
      
      <div className="home-buttons">
        <Link to="/report" className="btn-primary">
          📢 Report a Disaster
        </Link>
        <Link to="/donate" className="btn-secondary">
          💚 Explore Donation Opportunities
        </Link>
      </div>

      <div className="container" style={{ marginTop: '4rem', textAlign: 'left' }}>
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
          gap: '2rem',
          maxWidth: '900px',
          margin: '0 auto'
        }}>
          <div style={{ background: 'white', padding: '2rem', borderRadius: '0.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <h3 style={{ color: '#3b82f6', marginBottom: '1rem' }}>🤖 AI Analysis</h3>
            <p style={{ color: '#6b7280' }}>
              Our AI automatically analyzes disaster reports to determine severity levels, helping prioritize urgent cases.
            </p>
          </div>
          
          <div style={{ background: 'white', padding: '2rem', borderRadius: '0.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <h3 style={{ color: '#10b981', marginBottom: '1rem' }}>🎯 Direct Impact</h3>
            <p style={{ color: '#6b7280' }}>
              Donors can see exactly where their contributions go and track the delivery status in real-time.
            </p>
          </div>
          
          <div style={{ background: 'white', padding: '2rem', borderRadius: '0.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <h3 style={{ color: '#f59e0b', marginBottom: '1rem' }}>📊 Full Transparency</h3>
            <p style={{ color: '#6b7280' }}>
              Admin dashboard provides complete oversight of all donations from pending to delivered.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Home;
