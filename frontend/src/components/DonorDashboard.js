import React, { useState, useEffect } from 'react';
import { getReports, createDonation, createUser, getRecommendedReport, findCollectionPoint, calculateDeliveryRoute } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import LocationPicker from './LocationPicker';
import DeliveryRouteVisualization from './DeliveryRouteVisualization';

function DonorDashboard() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [filteredReports, setFilteredReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [severityFilter, setSeverityFilter] = useState('All');
  const [selectedReport, setSelectedReport] = useState(null);
  const [showDonateModal, setShowDonateModal] = useState(false);
  const [useAIDistribution, setUseAIDistribution] = useState(false);
  const [aiRecommendation, setAiRecommendation] = useState(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [freeDonation, setFreeDonation] = useState(false);
  const [donorLocation, setDonorLocation] = useState(null);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [collectionPoint, setCollectionPoint] = useState(null);
  const [loadingCollectionPoint, setLoadingCollectionPoint] = useState(false);
  const [showLocationMap, setShowLocationMap] = useState(false);
  const [deliveryRoute, setDeliveryRoute] = useState(null);
  const [loadingDeliveryRoute, setLoadingDeliveryRoute] = useState(false);
  const [donationForm, setDonationForm] = useState({
    donorName: '',
    donorEmail: '',
    amount: '',
    items: ''
  });
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchReports();
  }, []);

  useEffect(() => {
    if (severityFilter === 'All') {
      setFilteredReports(reports);
    } else {
      setFilteredReports(reports.filter(r => r.severity === severityFilter));
    }
  }, [severityFilter, reports]);

  const fetchReports = async () => {
    try {
      const response = await getReports(true);
      setReports(response.data);
      setFilteredReports(response.data);
    } catch (error) {
      console.error('Error fetching reports:', error);
      setMessage({ type: 'error', text: 'Failed to load reports' });
    } finally {
      setLoading(false);
    }
  };

  const handleDonateClick = (report) => {
    setSelectedReport(report);
    setShowDonateModal(true);
    setMessage({ type: '', text: '' });
    setUseAIDistribution(false);
    setAiRecommendation(null);
    
    // Auto-fill donor information if logged in
    if (isAuthenticated && user) {
      setDonationForm({
        donorName: user.name,
        donorEmail: user.email,
        amount: '',
        items: ''
      });
    } else {
      setDonationForm({
        donorName: '',
        donorEmail: '',
        amount: '',
        items: ''
      });
    }
  };

  const handleAIDistribution = () => {
    setUseAIDistribution(true);
    setFreeDonation(false);
    setSelectedReport(null);
    setShowDonateModal(true);
    setMessage({ type: '', text: '' });
    setAiRecommendation(null);
    
    // Auto-fill donor information if logged in
    if (isAuthenticated && user) {
      setDonationForm({
        donorName: user.name,
        donorEmail: user.email,
        amount: '',
        items: ''
      });
    } else {
      setDonationForm({
        donorName: '',
        donorEmail: '',
        amount: '',
        items: ''
      });
    }
  };

  const handleFreeDonation = () => {
    setFreeDonation(true);
    setUseAIDistribution(false);
    setSelectedReport(null);
    setShowDonateModal(true);
    setMessage({ type: '', text: '' });
    setAiRecommendation(null);
    
    // Auto-fill donor information if logged in
    if (isAuthenticated && user) {
      setDonationForm({
        donorName: user.name,
        donorEmail: user.email,
        amount: '',
        items: ''
      });
    } else {
      setDonationForm({
        donorName: '',
        donorEmail: '',
        amount: '',
        items: ''
      });
    }
  };

  const requestDonorLocation = () => {
    if (!navigator.geolocation) {
      setMessage({ type: 'error', text: 'Geolocation is not supported by your browser' });
      return;
    }

    setLoadingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const location = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        };
        
        // Get location name using reverse geocoding
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${location.latitude}&lon=${location.longitude}&format=json`
          );
          const data = await response.json();
          location.name = data.display_name || `${location.latitude}, ${location.longitude}`;
        } catch (error) {
          location.name = `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`;
        }
        
        setDonorLocation(location);
        setMessage({ type: 'success', text: '📍 Location captured successfully!' });
        setLoadingLocation(false);
        
        // If report is selected, find collection point
        if (selectedReport && selectedReport.latitude && selectedReport.longitude) {
          findOptimalCollectionPoint(location.latitude, location.longitude, selectedReport.id);
        }
      },
      (error) => {
        console.error('Error getting location:', error);
        setMessage({ type: 'error', text: 'Failed to get location. Please check permissions.' });
        setLoadingLocation(false);
      }
    );
  };

  const findOptimalCollectionPoint = async (donorLat, donorLon, reportId) => {
    setLoadingCollectionPoint(true);
    try {
      const response = await findCollectionPoint(donorLat, donorLon, reportId);
      setCollectionPoint(response.data);
      
      if (response.data.collection_point_found) {
        setMessage({
          type: 'success',
          text: `✅ Collection point found: ${response.data.optimal_office.name}`
        });
      }
    } catch (error) {
      console.error('Error finding collection point:', error);
    } finally {
      setLoadingCollectionPoint(false);
    }
  };

  const calculateCompleteDeliveryRoute = async (donorLat, donorLon, victimLat, victimLon) => {
    setLoadingDeliveryRoute(true);
    try {
      console.log('Calculating route with coordinates:', { donorLat, donorLon, victimLat, victimLon });
      
      const response = await calculateDeliveryRoute(donorLat, donorLon, victimLat, victimLon, true, true);
      console.log('API Response:', response.data);
      
      // Backend returns nested structure: { route: {...}, donor_office: {...}, ... }
      // Extract the route object which contains waypoints, total_distance_km, etc.
      const routeInfo = response.data.route;
      console.log('Extracted route info:', routeInfo);
      
      // Add additional info from the response
      const completeRouteData = {
        ...routeInfo,
        donor_office: response.data.donor_office,
        victim_office: response.data.victim_office
      };
      
      console.log('Complete route data to be set:', completeRouteData);
      setDeliveryRoute(completeRouteData);
      
      setMessage({
        type: 'success',
        text: `✅ Delivery route calculated: ${routeInfo.total_distance_km} km, estimated ${routeInfo.estimated_delivery_days} days`
      });
    } catch (error) {
      console.error('Error calculating delivery route:', error);
      console.error('Error details:', error.response?.data);
      setMessage({ type: 'error', text: 'Failed to calculate delivery route' });
    } finally {
      setLoadingDeliveryRoute(false);
    }
  };

  const handleLocationSelected = (location) => {
    setDonorLocation(location);
    setShowLocationMap(false);
    setMessage({ type: 'success', text: '📍 Location selected successfully!' });
    
    // Calculate delivery route if report has location
    if (selectedReport && selectedReport.latitude && selectedReport.longitude) {
      calculateCompleteDeliveryRoute(
        location.latitude,
        location.longitude,
        selectedReport.latitude,
        selectedReport.longitude
      );
    }
  };

  const getAIRecommendation = async () => {
    if (!donationForm.items) {
      setMessage({ type: 'error', text: 'Please describe the items you want to donate first' });
      return;
    }

    setLoadingAI(true);
    setMessage({ type: '', text: '' });

    try {
      const amount = donationForm.amount ? parseFloat(donationForm.amount) : 0;
      const response = await getRecommendedReport(donationForm.items, amount);
      
      setAiRecommendation(response.data);
      setSelectedReport(response.data.report);
      
      setMessage({
        type: 'success',
        text: `🤖 AI Recommendation: Your donation best matches "${response.data.report.location}" - ${response.data.report.severity} severity disaster`
      });
    } catch (error) {
      console.error('Error getting AI recommendation:', error);
      setMessage({ 
        type: 'error', 
        text: 'AI recommendation unavailable. Using fallback matching instead.' 
      });
    } finally {
      setLoadingAI(false);
    }
  };

  const handleDonationSubmit = async (e) => {
    e.preventDefault();
    
    try {
      // Use logged-in user's ID if available, otherwise create/find user
      let donorId;
      
      if (isAuthenticated && user) {
        donorId = user.id;
      } else {
        try {
          const userResponse = await createUser({
            name: donationForm.donorName,
            email: donationForm.donorEmail,
            role: 'donor'
          });
          donorId = userResponse.data.id;
        } catch (err) {
          // If user exists, use a default donor ID for demo
          donorId = 2;
        }
      }

      // Create donation - report_id can be null for free donations
      await createDonation({
        donor_id: donorId,
        report_id: selectedReport ? selectedReport.id : null,
        amount: donationForm.amount ? parseFloat(donationForm.amount) : null,
        items: donationForm.items,
        donor_latitude: donorLocation ? donorLocation.latitude : null,
        donor_longitude: donorLocation ? donorLocation.longitude : null,
        donor_location_name: donorLocation ? donorLocation.name : null
      });

      if (freeDonation) {
        setMessage({ 
          type: 'success', 
          text: '✅ Thank you! Your donation has been stored in inventory and will be distributed when matching needs appear!' 
        });
      } else if (collectionPoint && collectionPoint.collection_point_found) {
        setMessage({ 
          type: 'success', 
          text: `✅ Donation recorded! Please deliver to ${collectionPoint.optimal_office.name} - ${collectionPoint.optimal_office.donor_distance_km} km away!` 
        });
      } else {
        setMessage({ 
          type: 'success', 
          text: 'Thank you! Your donation has been recorded successfully. View it in "My Donations"!' 
        });
      }

      // Reset form
      setDonationForm({
        donorName: '',
        donorEmail: '',
        amount: '',
        items: ''
      });

      setTimeout(() => {
        setShowDonateModal(false);
        setSelectedReport(null);
        setFreeDonation(false);
        
        // Navigate to My Donations if logged in
        if (isAuthenticated) {
          navigate('/my-donations');
        }
      }, 2000);

    } catch (error) {
      console.error('Error submitting donation:', error);
      setMessage({ type: 'error', text: 'Failed to record donation. Please try again.' });
    }
  };

  const getSeverityClass = (severity) => {
    switch (severity) {
      case 'High': return 'severity-high';
      case 'Medium': return 'severity-medium';
      case 'Low': return 'severity-low';
      default: return 'severity-low';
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
      <h2>💚 Donation Opportunities</h2>

      {/* AI Distribution CTA */}
      <div style={{
        background: 'linear-gradient(135deg, #A8C686 0%, #9FBF7F 100%)',
        color: '#2D5016',
        padding: '1.5rem',
        borderRadius: '0.75rem',
        marginBottom: '1rem',
        boxShadow: '0 4px 6px rgba(45, 80, 22, 0.2)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
        border: '2px solid #C4D82E'
      }}>
        <div style={{ flex: 1 }}>
          <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.25rem', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span>🤖</span>
            <span>AI-Powered Smart Distribution</span>
          </h3>
          <p style={{ margin: 0, opacity: 0.9, fontSize: '0.95rem' }}>
            Not sure where to donate? Let our AI analyze disaster reports and match your donation to where it's needed most!
          </p>
        </div>
        <button
          onClick={handleAIDistribution}
          style={{
            background: '#C4D82E',
            color: '#2D5016',
            border: '2px solid #2D5016',
            padding: '0.75rem 1.5rem',
            borderRadius: '0.5rem',
            fontSize: '1rem',
            fontWeight: '600',
            cursor: 'pointer',
            boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
            transition: 'transform 0.2s',
            whiteSpace: 'nowrap'
          }}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
        >
          🎯 Let AI Choose for Me
        </button>
      </div>

      {/* Free Donation CTA */}
      <div style={{
        background: 'linear-gradient(135deg, #E8F5E3 0%, #EAF6E5 100%)',
        color: '#2D5016',
        padding: '1.5rem',
        borderRadius: '0.75rem',
        marginBottom: '2rem',
        boxShadow: '0 4px 6px rgba(45, 80, 22, 0.1)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
        border: '2px solid #A8C686'
      }}>
        <div style={{ flex: 1 }}>
          <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.25rem', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span>🎁</span>
            <span>Donate Freely - No Specific Target</span>
          </h3>
          <p style={{ margin: 0, opacity: 0.9, fontSize: '0.95rem' }}>
            Want to donate money or items that aren't requested yet? We'll store them in inventory and distribute automatically when matching needs appear!
          </p>
        </div>
        <button
          onClick={handleFreeDonation}
          style={{
            background: '#A8C686',
            color: '#FFFFFF',
            border: '2px solid #2D5016',
            padding: '0.75rem 1.5rem',
            borderRadius: '0.5rem',
            fontSize: '1rem',
            fontWeight: '600',
            cursor: 'pointer',
            boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
            transition: 'transform 0.2s',
            whiteSpace: 'nowrap'
          }}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
        >
          💰 Donate to Inventory
        </button>
      </div>

      <div className="filter-section">
        <span style={{ fontWeight: '600', marginRight: '1rem' }}>Filter by Severity:</span>
        {['All', 'High', 'Medium', 'Low'].map(severity => (
          <button
            key={severity}
            className={`filter-btn ${severityFilter === severity ? 'active' : ''}`}
            onClick={() => setSeverityFilter(severity)}
          >
            {severity}
          </button>
        ))}
      </div>

      {message.text && !showDonateModal && (
        <div className={`alert alert-${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="cards-grid">
        {filteredReports.length === 0 ? (
          <p style={{ gridColumn: '1 / -1', textAlign: 'center', color: '#6b7280' }}>
            No reports found matching the selected filter.
          </p>
        ) : (
          filteredReports.map(report => (
            <div key={report.id} className="card">
              <div className="card-header">
                <h3 style={{ fontSize: '1.25rem', color: '#1f2937' }}>
                  📍 {report.location}
                </h3>
                <span className={`severity-badge ${getSeverityClass(report.severity)}`}>
                  {report.severity}
                </span>
              </div>

              <div className="card-content">
                <p><strong>Description:</strong></p>
                <p style={{ marginBottom: '1rem' }}>{report.description}</p>
                
                <p><strong>Needs:</strong> {report.needs}</p>
                
                {report.latitude && report.longitude && (
                  <p><strong>Coordinates:</strong> {report.latitude}, {report.longitude}</p>
                )}
                
                <p style={{ fontSize: '0.875rem', color: '#9ca3af', marginTop: '0.5rem' }}>
                  Reported: {new Date(report.created_at).toLocaleDateString()}
                </p>
              </div>

              <div className="card-footer">
                <button 
                  className="btn-donate"
                  onClick={() => handleDonateClick(report)}
                >
                  💝 Donate Now
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Donation Modal */}
      {showDonateModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            padding: '2rem',
            borderRadius: '0.5rem',
            maxWidth: '500px',
            width: '90%',
            maxHeight: '90vh',
            overflow: 'auto'
          }}>
            {freeDonation ? (
              <>
                <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span>🎁</span>
                  <span>Free Donation - Inventory Storage</span>
                </h3>
                <div style={{ 
                  background: '#E8F5E3', 
                  border: '2px solid #A8C686', 
                  padding: '1rem', 
                  borderRadius: '0.5rem', 
                  marginBottom: '1.5rem'
                }}>
                  <p style={{ color: '#2D5016', marginBottom: '0.5rem', fontWeight: '600' }}>
                    📦 How it works:
                  </p>
                  <ul style={{ color: '#2D5016', marginLeft: '1.5rem', fontSize: '0.9rem' }}>
                    <li>Your donation will be stored in our inventory</li>
                    <li>When new disaster reports arrive with matching needs, we'll automatically distribute your items</li>
                    <li>If you donate more than needed, excess will be saved for future disasters</li>
                  </ul>
                </div>
              </>
            ) : useAIDistribution ? (
              <>
                <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span>🤖</span>
                  <span>AI-Powered Donation</span>
                </h3>
                <p style={{ color: '#6b7280', marginBottom: '1.5rem' }}>
                  Our AI will analyze all disaster reports and match your donation to where it's needed most
                </p>
              </>
            ) : (
              <>
                <h3 style={{ marginBottom: '1rem' }}>Donate to Report #{selectedReport?.id}</h3>
                <p style={{ color: '#6b7280', marginBottom: '1.5rem' }}>
                  Location: {selectedReport?.location}
                </p>
              </>
            )}

            {message.text && (
              <div className={`alert alert-${message.type}`}>
                {message.text}
              </div>
            )}

            <form onSubmit={handleDonationSubmit}>
              <div className="form-group">
                <label>Your Name *</label>
                <input
                  type="text"
                  value={donationForm.donorName}
                  onChange={(e) => setDonationForm({...donationForm, donorName: e.target.value})}
                  required
                  disabled={isAuthenticated}
                  style={isAuthenticated ? { backgroundColor: '#f3f4f6', cursor: 'not-allowed' } : {}}
                />
                {isAuthenticated && (
                  <small style={{ color: '#10b981', fontSize: '0.75rem' }}>
                    ✓ Auto-filled from your account
                  </small>
                )}
              </div>

              <div className="form-group">
                <label>Your Email *</label>
                <input
                  type="email"
                  value={donationForm.donorEmail}
                  onChange={(e) => setDonationForm({...donationForm, donorEmail: e.target.value})}
                  required
                  disabled={isAuthenticated}
                  style={isAuthenticated ? { backgroundColor: '#f3f4f6', cursor: 'not-allowed' } : {}}
                />
                {isAuthenticated && (
                  <small style={{ color: '#10b981', fontSize: '0.75rem' }}>
                    ✓ Auto-filled from your account
                  </small>
                )}
              </div>

              <div className="form-group">
                <label>Items to Donate *</label>
                <textarea
                  value={donationForm.items}
                  onChange={(e) => setDonationForm({...donationForm, items: e.target.value})}
                  required
                  placeholder="e.g., 100 bottles of water, 50 food packs, 20 blankets, medical supplies"
                  rows="3"
                />
              </div>

              {/* Location Sharing with Interactive Map */}
              {!freeDonation && selectedReport && (
                <div style={{
                  background: '#EAF6E5',
                  padding: '1rem',
                  borderRadius: '0.5rem',
                  marginBottom: '1rem',
                  border: '1px solid #A8C686'
                }}>
                  <div style={{ marginBottom: '0.5rem', fontWeight: '600', color: '#2D5016' }}>
                    📍 Share Your Location (Optional but Recommended)
                  </div>
                  <p style={{ fontSize: '0.875rem', color: '#3A5A1F', marginBottom: '0.75rem' }}>
                    Select your location on the map to help us calculate delivery route and time!
                  </p>
                  
                  {!donorLocation ? (
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowLocationMap(!showLocationMap)}
                        style={{
                          padding: '0.5rem 1rem',
                          background: '#A8C686',
                          color: '#FFFFFF',
                          border: 'none',
                          borderRadius: '0.375rem',
                          cursor: 'pointer',
                          fontWeight: '600',
                          marginRight: '0.5rem'
                        }}
                      >
                        {showLocationMap ? '📍 Hide Map' : '�️ Select Location on Map'}
                      </button>
                      
                      {showLocationMap && (
                        <div style={{ marginTop: '1rem' }}>
                          <LocationPicker
                            onLocationSelect={handleLocationSelected}
                            initialLocation={selectedReport ? {
                              latitude: selectedReport.latitude,
                              longitude: selectedReport.longitude
                            } : null}
                            height="400px"
                          />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div>
                      <div style={{ fontSize: '0.875rem', color: '#2D5016', marginBottom: '0.5rem' }}>
                        ✅ Location: {donorLocation.name}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setDonorLocation(null);
                          setDeliveryRoute(null);
                          setShowLocationMap(false);
                        }}
                        style={{
                          padding: '0.4rem 0.8rem',
                          background: '#ef4444',
                          color: '#FFFFFF',
                          border: 'none',
                          borderRadius: '0.375rem',
                          cursor: 'pointer',
                          fontSize: '0.875rem'
                        }}
                      >
                        🔄 Change Location
                      </button>
                    </div>
                  )}
                  
                  {loadingDeliveryRoute && (
                    <div style={{ marginTop: '0.75rem', fontSize: '0.875rem', color: '#6b7280' }}>
                      🔄 Calculating delivery route and estimated time...
                    </div>
                  )}
                </div>
              )}

              {/* Delivery Route Visualization */}
              {deliveryRoute && donorLocation && selectedReport && (
                <div style={{ marginBottom: '1rem' }}>
                  <DeliveryRouteVisualization
                    routeData={deliveryRoute}
                    donorLocation={donorLocation}
                    victimLocation={{
                      latitude: selectedReport.latitude,
                      longitude: selectedReport.longitude
                    }}
                  />
                </div>
              )}

              {useAIDistribution && !selectedReport && (
                <button
                  type="button"
                  onClick={getAIRecommendation}
                  disabled={loadingAI || !donationForm.items}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    background: loadingAI ? '#9ca3af' : '#A8C686',
                    color: '#2D5016',
                    border: 'none',
                    borderRadius: '0.375rem',
                    fontSize: '1rem',
                    fontWeight: '600',
                    cursor: loadingAI || !donationForm.items ? 'not-allowed' : 'pointer',
                    marginBottom: '1rem',
                    transition: 'background-color 0.2s'
                  }}
                >
                  {loadingAI ? '🔄 AI Analyzing...' : '🎯 Get AI Recommendation'}
                </button>
              )}

              {aiRecommendation && selectedReport && (
                <div style={{
                  background: '#E8F5E3',
                  border: '2px solid #A8C686',
                  borderRadius: '0.5rem',
                  padding: '1rem',
                  marginBottom: '1rem'
                }}>
                  <h4 style={{ 
                    margin: '0 0 0.5rem 0', 
                    color: '#2D5016',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}>
                    <span>✨</span>
                    <span>AI Matched Your Donation</span>
                  </h4>
                  <p style={{ margin: '0 0 0.5rem 0', color: '#3A5A1F' }}>
                    <strong>Location:</strong> {selectedReport.location}
                  </p>
                  <p style={{ margin: '0 0 0.5rem 0', color: '#3A5A1F' }}>
                    <strong>Severity:</strong> <span className={`severity-badge ${getSeverityClass(selectedReport.severity)}`} style={{ marginLeft: '0.5rem' }}>
                      {selectedReport.severity}
                    </span>
                  </p>
                  <p style={{ margin: '0 0 0.5rem 0', color: '#3A5A1F' }}>
                    <strong>Needs:</strong> {selectedReport.needs}
                  </p>
                  <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.875rem', color: '#2D5016' }}>
                    <em>{selectedReport.description}</em>
                  </p>
                </div>
              )}

              <div className="form-group">
                <label>Amount (NPR) - optional</label>
                <input
                  type="number"
                  step="0.01"
                  value={donationForm.amount}
                  onChange={(e) => setDonationForm({...donationForm, amount: e.target.value})}
                  placeholder="0.00"
                />
              </div>

              <div style={{ display: 'flex', gap: '1rem' }}>
                <button 
                  type="submit" 
                  style={{ flex: 1 }}
                  disabled={useAIDistribution && !selectedReport}
                >
                  {freeDonation 
                    ? '💰 Donate to Inventory' 
                    : useAIDistribution && !selectedReport 
                    ? '⚠️ Get AI Recommendation First' 
                    : 'Submit Donation'}
                </button>
                <button 
                  type="button" 
                  onClick={() => {
                    setShowDonateModal(false);
                    setSelectedReport(null);
                    setUseAIDistribution(false);
                    setAiRecommendation(null);
                    setMessage({ type: '', text: '' });
                  }}
                  style={{ 
                    flex: 1, 
                    backgroundColor: '#6b7280' 
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default DonorDashboard;
