import React, { useState, useEffect, useCallback } from 'react';
import { getReports, getDonations, getUsers } from '../services/api';
import { useAuth } from '../context/AuthContext';

function MyReports() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [donations, setDonations] = useState([]);
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchMyReports = useCallback(async () => {
    try {
      const [reportsRes, donationsRes, usersRes] = await Promise.all([
        getReports(false),
        getDonations(),
        getUsers()
      ]);

      // Filter reports created by current user
      const myReports = reportsRes.data.filter(r => r.user_id === user.id);
      setReports(myReports);
      setDonations(donationsRes.data);
      setDonors(usersRes.data);
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchMyReports();
  }, [fetchMyReports]);

  const getDonationsForReport = (reportId) => {
    return donations.filter(d => d.report_id === reportId);
  };

  const getDonorName = (donorId) => {
    const donor = donors.find(d => d.id === donorId);
    return donor ? donor.name : 'Anonymous Donor';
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

  const getTotalDonations = (reportId) => {
    const reportDonations = getDonationsForReport(reportId);
    const totalAmount = reportDonations.reduce((sum, d) => sum + (d.amount || 0), 0);
    return totalAmount;
  };

  const getSeverityClass = (severity) => {
    switch (severity) {
      case 'High': return 'severity-high';
      case 'Medium': return 'severity-medium';
      case 'Low': return 'severity-low';
      default: return 'severity-low';
    }
  };

  // Calculate overall statistics
  const getOverallStats = () => {
    const totalReports = reports.length;
    const totalDonations = donations.filter(d => 
      reports.some(r => r.id === d.report_id)
    ).length;
    const pendingDonations = donations.filter(d => 
      reports.some(r => r.id === d.report_id) && d.status === 'Pending'
    ).length;
    const inTransitDonations = donations.filter(d => 
      reports.some(r => r.id === d.report_id) && d.status === 'In Transit'
    ).length;
    const deliveredDonations = donations.filter(d => 
      reports.some(r => r.id === d.report_id) && d.status === 'Delivered'
    ).length;
    const totalAmount = donations
      .filter(d => reports.some(r => r.id === d.report_id))
      .reduce((sum, d) => sum + (d.amount || 0), 0);

    return {
      totalReports,
      totalDonations,
      pendingDonations,
      inTransitDonations,
      deliveredDonations,
      totalAmount
    };
  };

  const stats = getOverallStats();

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="container dashboard">
      <h2>📢 My Disaster Reports</h2>
      <p style={{ color: '#6b7280', marginBottom: '2rem' }}>
        Track your reports and see who's helping
      </p>

      {/* Donation Status Summary - Only show if there are donations */}
      {stats.totalDonations > 0 && (
        <div style={{
          background: 'linear-gradient(135deg, #A8C686 0%, #9FBF7F 100%)',
          color: '#2D5016',
          padding: '1.5rem',
          borderRadius: '0.75rem',
          marginBottom: '2rem',
          boxShadow: '0 4px 6px rgba(45, 80, 22, 0.2)',
          border: '2px solid #C4D82E'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            marginBottom: '1rem'
          }}>
            <span style={{ fontSize: '2rem' }}>🎉</span>
            <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '600' }}>
              Great News! You've Received {stats.totalDonations} Donation{stats.totalDonations > 1 ? 's' : ''}
            </h3>
          </div>
          
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '1rem'
          }}>
            {stats.pendingDonations > 0 && (
              <div style={{
                background: 'rgba(255, 255, 255, 0.2)',
                padding: '1rem',
                borderRadius: '0.5rem',
                backdropFilter: 'blur(10px)'
              }}>
                <div style={{ fontSize: '0.875rem', marginBottom: '0.25rem', opacity: 0.9 }}>
                  ⏳ Pending
                </div>
                <div style={{ fontSize: '1.75rem', fontWeight: '700' }}>
                  {stats.pendingDonations}
                </div>
              </div>
            )}
            
            {stats.inTransitDonations > 0 && (
              <div style={{
                background: 'rgba(255, 255, 255, 0.2)',
                padding: '1rem',
                borderRadius: '0.5rem',
                backdropFilter: 'blur(10px)'
              }}>
                <div style={{ fontSize: '0.875rem', marginBottom: '0.25rem', opacity: 0.9 }}>
                  🚚 In Transit
                </div>
                <div style={{ fontSize: '1.75rem', fontWeight: '700' }}>
                  {stats.inTransitDonations}
                </div>
              </div>
            )}
            
            {stats.deliveredDonations > 0 && (
              <div style={{
                background: 'rgba(255, 255, 255, 0.2)',
                padding: '1rem',
                borderRadius: '0.5rem',
                backdropFilter: 'blur(10px)'
              }}>
                <div style={{ fontSize: '0.875rem', marginBottom: '0.25rem', opacity: 0.9 }}>
                  ✅ Delivered
                </div>
                <div style={{ fontSize: '1.75rem', fontWeight: '700' }}>
                  {stats.deliveredDonations}
                </div>
              </div>
            )}
            
            {stats.totalAmount > 0 && (
              <div style={{
                background: 'rgba(255, 255, 255, 0.2)',
                padding: '1rem',
                borderRadius: '0.5rem',
                backdropFilter: 'blur(10px)'
              }}>
                <div style={{ fontSize: '0.875rem', marginBottom: '0.25rem', opacity: 0.9 }}>
                  💰 Total Value
                </div>
                <div style={{ fontSize: '1.75rem', fontWeight: '700' }}>
                  ₹{stats.totalAmount.toFixed(2)}
                </div>
              </div>
            )}
          </div>
          
          <p style={{ 
            margin: '1rem 0 0 0', 
            fontSize: '0.875rem', 
            opacity: 0.9,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <span>💚</span>
            <span>
              {stats.deliveredDonations > 0 
                ? `${stats.deliveredDonations} donation${stats.deliveredDonations > 1 ? 's have' : ' has'} been delivered to you!`
                : stats.inTransitDonations > 0
                ? `${stats.inTransitDonations} donation${stats.inTransitDonations > 1 ? 's are' : ' is'} on the way!`
                : `${stats.pendingDonations} donation${stats.pendingDonations > 1 ? 's are' : ' is'} being prepared for delivery.`
              }
            </span>
          </p>
        </div>
      )}

      {reports.length === 0 ? (
        <div style={{
          background: 'white',
          padding: '3rem',
          borderRadius: '0.5rem',
          textAlign: 'center',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📝</div>
          <h3 style={{ color: '#1f2937', marginBottom: '0.5rem' }}>No reports yet</h3>
          <p style={{ color: '#6b7280', marginBottom: '1.5rem' }}>
            Report a disaster to get help from donors
          </p>
          <a href="/report" className="btn-primary" style={{ display: 'inline-block' }}>
            Report Disaster
          </a>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {reports.map(report => {
            const reportDonations = getDonationsForReport(report.id);
            const totalAmount = getTotalDonations(report.id);
            const hasNewDonations = reportDonations.length > 0;

            return (
              <div key={report.id} style={{
                background: 'white',
                borderRadius: '0.5rem',
                padding: '1.5rem',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                border: hasNewDonations ? '2px solid #10b981' : '1px solid #e5e7eb'
              }}>
                {/* Report Header */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: '1rem',
                  flexWrap: 'wrap',
                  gap: '1rem'
                }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                      <h3 style={{ color: '#1f2937', fontSize: '1.25rem', margin: 0 }}>
                        Report #{report.id}
                      </h3>
                      <span className={`severity-badge ${getSeverityClass(report.severity)}`}>
                        {report.severity}
                      </span>
                      {hasNewDonations && (
                        <span style={{
                          background: '#10b981',
                          color: 'white',
                          padding: '0.25rem 0.75rem',
                          borderRadius: '9999px',
                          fontSize: '0.75rem',
                          fontWeight: '600',
                          animation: 'pulse 2s infinite'
                        }}>
                          💚 {reportDonations.length} Donation{reportDonations.length > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                    <p style={{ color: '#6b7280', fontSize: '0.875rem', margin: 0 }}>
                      📍 {report.location} • Reported on {new Date(report.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {/* Report Details */}
                <div style={{
                  padding: '1rem',
                  backgroundColor: '#f9fafb',
                  borderRadius: '0.375rem',
                  marginBottom: '1rem'
                }}>
                  <p style={{ color: '#1f2937', marginBottom: '0.5rem', lineHeight: '1.6' }}>
                    <strong>Description:</strong> {report.description}
                  </p>
                  <p style={{ color: '#1f2937', margin: 0 }}>
                    <strong>Needs:</strong> {report.needs}
                  </p>
                </div>

                {/* Donation Statistics */}
                {reportDonations.length > 0 && (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                    gap: '1rem',
                    padding: '1rem',
                    backgroundColor: '#ecfdf5',
                    borderRadius: '0.375rem',
                    marginBottom: '1rem'
                  }}>
                    <div>
                      <div style={{ fontSize: '0.875rem', color: '#065f46', marginBottom: '0.25rem' }}>
                        Total Donations
                      </div>
                      <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#10b981' }}>
                        {reportDonations.length}
                      </div>
                    </div>
                    {totalAmount > 0 && (
                      <div>
                        <div style={{ fontSize: '0.875rem', color: '#065f46', marginBottom: '0.25rem' }}>
                          Total Amount
                        </div>
                        <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#10b981' }}>
                          ₹{totalAmount.toFixed(2)}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Donations List */}
                {reportDonations.length > 0 ? (
                  <div style={{
                    borderTop: '2px solid #e5e7eb',
                    paddingTop: '1rem'
                  }}>
                    <h4 style={{ 
                      color: '#1f2937', 
                      marginBottom: '1rem',
                      fontSize: '1rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}>
                      💝 Donations Received
                    </h4>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {reportDonations.map(donation => (
                        <div key={donation.id} style={{
                          background: '#f9fafb',
                          padding: '1rem',
                          borderRadius: '0.375rem',
                          borderLeft: `4px solid ${getStatusColor(donation.status)}`
                        }}>
                          {/* Donor Info */}
                          <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            marginBottom: '0.75rem',
                            flexWrap: 'wrap',
                            gap: '0.5rem'
                          }}>
                            <div>
                              <div style={{ 
                                fontSize: '1rem', 
                                fontWeight: '600', 
                                color: '#1f2937',
                                marginBottom: '0.25rem'
                              }}>
                                👤 {getDonorName(donation.donor_id)}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                                Donated on {new Date(donation.created_at).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric'
                                })}
                              </div>
                            </div>
                            
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.5rem',
                              padding: '0.375rem 0.75rem',
                              backgroundColor: getStatusColor(donation.status) + '20',
                              color: getStatusColor(donation.status),
                              borderRadius: '9999px',
                              fontSize: '0.875rem',
                              fontWeight: '600'
                            }}>
                              <span>{getStatusIcon(donation.status)}</span>
                              <span>{donation.status}</span>
                            </div>
                          </div>

                          {/* Donation Details */}
                          <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                            gap: '0.75rem',
                            fontSize: '0.875rem'
                          }}>
                            {donation.amount && (
                              <div>
                                <span style={{ color: '#6b7280' }}>Amount: </span>
                                <span style={{ color: '#1f2937', fontWeight: '600' }}>
                                  ₹{donation.amount.toFixed(2)}
                                </span>
                              </div>
                            )}
                            {donation.items && (
                              <div>
                                <span style={{ color: '#6b7280' }}>Items: </span>
                                <span style={{ color: '#1f2937' }}>{donation.items}</span>
                              </div>
                            )}
                          </div>

                          {/* Progress Indicator */}
                          <div style={{ marginTop: '0.75rem' }}>
                            <div style={{
                              width: '100%',
                              height: '4px',
                              backgroundColor: '#e5e7eb',
                              borderRadius: '9999px',
                              overflow: 'hidden'
                            }}>
                              <div style={{
                                width: donation.status === 'Delivered' ? '100%' : 
                                       donation.status === 'In Transit' ? '66%' : '33%',
                                height: '100%',
                                backgroundColor: getStatusColor(donation.status),
                                transition: 'width 0.5s ease',
                                borderRadius: '9999px'
                              }}></div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div style={{
                    padding: '2rem',
                    textAlign: 'center',
                    color: '#6b7280',
                    backgroundColor: '#f9fafb',
                    borderRadius: '0.375rem',
                    border: '2px dashed #e5e7eb'
                  }}>
                    <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🤝</div>
                    <p style={{ margin: 0 }}>No donations yet. Donors will see your report!</p>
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

export default MyReports;
