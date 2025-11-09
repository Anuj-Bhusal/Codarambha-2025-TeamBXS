import React, { useState, useEffect } from 'react';
import { getDonations, getReports } from '../services/api';
import { useAuth } from '../context/AuthContext';

function MyDonations() {
  const { user } = useAuth();
  const [donations, setDonations] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMyDonations();
  }, [user]);

  const fetchMyDonations = async () => {
    try {
      const [donationsRes, reportsRes] = await Promise.all([
        getDonations(),
        getReports(false)
      ]);

      // Filter donations for current user
      const myDonations = donationsRes.data.filter(d => d.donor_id === user.id);
      setDonations(myDonations);
      setReports(reportsRes.data);
    } catch (error) {
      console.error('Error fetching donations:', error);
    } finally {
      setLoading(false);
    }
  };

  const getReportDetails = (reportId) => {
    return reports.find(r => r.id === reportId);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending': return '#f59e0b';
      case 'In Transit': return '#3b82f6';
      case 'Delivered': return '#10b981';
      default: return '#6b7280';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Pending': return '⏳';
      case 'In Transit': return '🚚';
      case 'Delivered': return '✅';
      default: return '📦';
    }
  };

  const getProgressPercentage = (status) => {
    switch (status) {
      case 'Pending': return 33;
      case 'In Transit': return 66;
      case 'Delivered': return 100;
      default: return 0;
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="container dashboard">
      <h2>💚 My Donations</h2>
      <p style={{ color: '#6b7280', marginBottom: '2rem' }}>
        Track all your donations and their delivery status
      </p>

      {donations.length === 0 ? (
        <div style={{
          background: 'white',
          padding: '3rem',
          borderRadius: '0.5rem',
          textAlign: 'center',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📦</div>
          <h3 style={{ color: '#1f2937', marginBottom: '0.5rem' }}>No donations yet</h3>
          <p style={{ color: '#6b7280', marginBottom: '1.5rem' }}>
            Start making a difference by donating to disaster victims
          </p>
          <a href="/donate" className="btn-primary" style={{ display: 'inline-block' }}>
            Browse Reports
          </a>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {donations.map(donation => {
            const report = getReportDetails(donation.report_id);
            const progress = getProgressPercentage(donation.status);

            return (
              <div key={donation.id} style={{
                background: 'white',
                borderRadius: '0.5rem',
                padding: '1.5rem',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
              }}>
                {/* Header */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: '1rem',
                  flexWrap: 'wrap',
                  gap: '1rem'
                }}>
                  <div>
                    <h3 style={{ color: '#1f2937', fontSize: '1.25rem', marginBottom: '0.5rem' }}>
                      Donation #{donation.id}
                    </h3>
                    <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>
                      Donated on {new Date(donation.created_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </p>
                  </div>
                  
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.5rem 1rem',
                    backgroundColor: getStatusColor(donation.status) + '20',
                    color: getStatusColor(donation.status),
                    borderRadius: '9999px',
                    fontWeight: '600'
                  }}>
                    <span style={{ fontSize: '1.25rem' }}>{getStatusIcon(donation.status)}</span>
                    <span>{donation.status}</span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div style={{ marginBottom: '1.5rem' }}>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginBottom: '0.5rem',
                    fontSize: '0.875rem'
                  }}>
                    <span style={{ color: progress >= 33 ? getStatusColor('Pending') : '#9ca3af' }}>
                      ⏳ Pending
                    </span>
                    <span style={{ color: progress >= 66 ? getStatusColor('In Transit') : '#9ca3af' }}>
                      🚚 In Transit
                    </span>
                    <span style={{ color: progress === 100 ? getStatusColor('Delivered') : '#9ca3af' }}>
                      ✅ Delivered
                    </span>
                  </div>
                  
                  <div style={{
                    width: '100%',
                    height: '8px',
                    backgroundColor: '#e5e7eb',
                    borderRadius: '9999px',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      width: `${progress}%`,
                      height: '100%',
                      backgroundColor: getStatusColor(donation.status),
                      transition: 'width 0.5s ease',
                      borderRadius: '9999px'
                    }}></div>
                  </div>
                </div>

                {/* Donation Details */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '1rem',
                  padding: '1rem',
                  backgroundColor: '#f9fafb',
                  borderRadius: '0.375rem',
                  marginBottom: '1rem'
                }}>
                  {donation.amount && (
                    <div>
                      <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.25rem' }}>
                        Amount
                      </div>
                      <div style={{ fontSize: '1.125rem', fontWeight: '600', color: '#1f2937' }}>
                      <span style={{ fontSize: '1.5rem', fontWeight: '700', color: '#2D5016' }}>
                        ₹{donation.amount.toFixed(2)}
                      </span>
                      <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>NPR</span>
                      </div>
                    </div>
                  )}
                  
                  {donation.items && (
                    <div>
                      <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.25rem' }}>
                        Items Donated
                      </div>
                      <div style={{ fontSize: '0.875rem', color: '#1f2937' }}>
                        {donation.items}
                      </div>
                    </div>
                  )}
                  
                  {donation.total_distance_km && (
                    <div>
                      <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.25rem' }}>
                        📏 Total Distance
                      </div>
                      <div style={{ fontSize: '1.125rem', fontWeight: '600', color: '#3b82f6' }}>
                        {donation.total_distance_km} km
                      </div>
                    </div>
                  )}
                  
                  {donation.estimated_delivery_days && (
                    <div>
                      <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.25rem' }}>
                        🚚 Estimated Delivery
                      </div>
                      <div style={{ fontSize: '1.125rem', fontWeight: '600', color: '#10b981' }}>
                        {donation.estimated_delivery_days} {donation.estimated_delivery_days === 1 ? 'Day' : 'Days'}
                      </div>
                    </div>
                  )}
                </div>

                {/* Report Details */}
                {report && (
                  <div style={{
                    borderTop: '1px solid #e5e7eb',
                    paddingTop: '1rem'
                  }}>
                    <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.5rem' }}>
                      Helping disaster in:
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                      <span style={{ fontSize: '1.125rem', fontWeight: '600', color: '#1f2937' }}>
                        📍 {report.location}
                      </span>
                      <span className={`severity-badge ${
                        report.severity === 'High' ? 'severity-high' :
                        report.severity === 'Medium' ? 'severity-medium' :
                        'severity-low'
                      }`}>
                        {report.severity}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.875rem', color: '#6b7280', lineHeight: '1.5' }}>
                      {report.description.length > 150 
                        ? report.description.substring(0, 150) + '...' 
                        : report.description}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default MyDonations;
