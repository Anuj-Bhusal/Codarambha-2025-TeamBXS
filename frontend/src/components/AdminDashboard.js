import React, { useState, useEffect } from 'react';
import { getDonations, getReports, updateDonationStatus } from '../services/api';

function AdminDashboard() {
  const [donations, setDonations] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [donationsRes, reportsRes] = await Promise.all([
        getDonations(),
        getReports(false) // Get all reports including unverified
      ]);
      
      setDonations(donationsRes.data);
      setReports(reportsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
      setMessage({ type: 'error', text: 'Failed to load data' });
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (donationId, newStatus) => {
    try {
      await updateDonationStatus(donationId, newStatus);
      
      // Update local state
      setDonations(donations.map(d => 
        d.id === donationId ? { ...d, status: newStatus } : d
      ));

      setMessage({ 
        type: 'success', 
        text: `Donation #${donationId} status updated to ${newStatus}` 
      });

      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (error) {
      console.error('Error updating status:', error);
      setMessage({ type: 'error', text: 'Failed to update status' });
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'Pending': return 'status-pending';
      case 'In Transit': return 'status-in-transit';
      case 'Delivered': return 'status-delivered';
      default: return '';
    }
  };

  const getReportLocation = (reportId) => {
    const report = reports.find(r => r.id === reportId);
    return report ? report.location : 'Unknown';
  };

  const getReportSeverity = (reportId) => {
    const report = reports.find(r => r.id === reportId);
    return report ? report.severity : 'Unknown';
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
      <h2>👨‍💼 Admin Dashboard</h2>

      {message.text && (
        <div className={`alert alert-${message.type}`}>
          {message.text}
        </div>
      )}

      {/* Statistics */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1.5rem',
        marginBottom: '2rem'
      }}>
        <div style={{
          background: 'white',
          padding: '1.5rem',
          borderRadius: '0.5rem',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#3b82f6' }}>
            {reports.length}
          </div>
          <div style={{ color: '#6b7280' }}>Total Reports</div>
        </div>

        <div style={{
          background: 'white',
          padding: '1.5rem',
          borderRadius: '0.5rem',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#10b981' }}>
            {donations.length}
          </div>
          <div style={{ color: '#6b7280' }}>Total Donations</div>
        </div>

        <div style={{
          background: 'white',
          padding: '1.5rem',
          borderRadius: '0.5rem',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#f59e0b' }}>
            {donations.filter(d => d.status === 'Pending').length}
          </div>
          <div style={{ color: '#6b7280' }}>Pending Donations</div>
        </div>

        <div style={{
          background: 'white',
          padding: '1.5rem',
          borderRadius: '0.5rem',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#059669' }}>
            {donations.filter(d => d.status === 'Delivered').length}
          </div>
          <div style={{ color: '#6b7280' }}>Delivered</div>
        </div>
      </div>

      {/* Donations Table */}
      <h3 style={{ marginBottom: '1rem', color: '#1f2937' }}>Manage Donations</h3>
      
      {donations.length === 0 ? (
        <div style={{ 
          background: 'white', 
          padding: '2rem', 
          borderRadius: '0.5rem',
          textAlign: 'center',
          color: '#6b7280'
        }}>
          No donations yet
        </div>
      ) : (
        <div className="admin-table">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Report Location</th>
                <th>Severity</th>
                <th>Donor ID</th>
                <th>Amount</th>
                <th>Items</th>
                <th>Status</th>
                <th>Date</th>
                <th>Update Status</th>
              </tr>
            </thead>
            <tbody>
              {donations.map(donation => (
                <tr key={donation.id}>
                  <td>#{donation.id}</td>
                  <td>{getReportLocation(donation.report_id)}</td>
                  <td>
                    <span className={`severity-badge ${
                      getReportSeverity(donation.report_id) === 'High' ? 'severity-high' :
                      getReportSeverity(donation.report_id) === 'Medium' ? 'severity-medium' :
                      'severity-low'
                    }`}>
                      {getReportSeverity(donation.report_id)}
                    </span>
                  </td>
                  <td>#{donation.donor_id}</td>
                  <td>{donation.amount ? `₹${donation.amount}` : '-'}</td>
                  <td>{donation.items || '-'}</td>
                  <td className={getStatusClass(donation.status)}>
                    <strong>{donation.status}</strong>
                  </td>
                  <td>{new Date(donation.created_at).toLocaleDateString()}</td>
                  <td>
                    <select
                      className="status-select"
                      value={donation.status}
                      onChange={(e) => handleStatusChange(donation.id, e.target.value)}
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Transit">In Transit</option>
                      <option value="Delivered">Delivered</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Reports Overview */}
      <h3 style={{ marginTop: '3rem', marginBottom: '1rem', color: '#1f2937' }}>
        All Reports Overview
      </h3>
      
      <div className="cards-grid">
        {reports.map(report => (
          <div key={report.id} className="card">
            <div className="card-header">
              <span style={{ fontWeight: 'bold' }}>Report #{report.id}</span>
              <span className={`severity-badge ${
                report.severity === 'High' ? 'severity-high' :
                report.severity === 'Medium' ? 'severity-medium' :
                'severity-low'
              }`}>
                {report.severity}
              </span>
            </div>
            <div className="card-content">
              <p><strong>Location:</strong> {report.location}</p>
              <p><strong>AI Score:</strong> {report.severity_score}</p>
              <p><strong>Needs:</strong> {report.needs}</p>
              <p><strong>Status:</strong> {report.verified ? '✅ Verified' : '⏳ Pending'}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default AdminDashboard;
