import React, { useState, useEffect } from 'react';
import { createReport, createUser, uploadReportImage } from '../services/api';
import { useAuth } from '../context/AuthContext';

function ReportForm() {
  const { user, isAuthenticated } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    description: '',
    location: '',
    latitude: '',
    longitude: '',
    needs: ''
  });
  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [gettingLocation, setGettingLocation] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchResults, setShowSearchResults] = useState(false);

  // Auto-fill user info if logged in
  useEffect(() => {
    if (isAuthenticated && user) {
      setFormData(prev => ({
        ...prev,
        name: user.name || '',
        email: user.email || ''
      }));
    }
  }, [isAuthenticated, user]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  // Get current location using browser's geolocation API
  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setMessage({
        type: 'error',
        text: 'Geolocation is not supported by your browser'
      });
      return;
    }

    setGettingLocation(true);
    setMessage({ type: '', text: '' });

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        
        // Update coordinates
        setFormData(prev => ({
          ...prev,
          latitude: latitude.toString(),
          longitude: longitude.toString()
        }));

        // Reverse geocode to get address
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
          );
          const data = await response.json();
          
          if (data.display_name) {
            setFormData(prev => ({
              ...prev,
              location: data.display_name,
              latitude: latitude.toString(),
              longitude: longitude.toString()
            }));
            setMessage({
              type: 'success',
              text: '✓ Location captured successfully!'
            });
          }
        } catch (error) {
          console.error('Error reverse geocoding:', error);
          setFormData(prev => ({
            ...prev,
            location: `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`
          }));
        }
        
        setGettingLocation(false);
      },
      (error) => {
        setGettingLocation(false);
        let errorMessage = 'Unable to retrieve your location';
        
        switch(error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Location permission denied. Please enable location access.';
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location information unavailable.';
            break;
          case error.TIMEOUT:
            errorMessage = 'Location request timed out.';
            break;
          default:
            errorMessage = 'An unknown error occurred.';
        }
        
        setMessage({
          type: 'error',
          text: errorMessage
        });
      }
    );
  };

  // Search for locations using Nominatim API
  const searchLocation = async (query) => {
    if (!query || query.length < 3) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5`
      );
      const data = await response.json();
      setSearchResults(data);
      setShowSearchResults(true);
    } catch (error) {
      console.error('Error searching location:', error);
    }
  };

  // Handle location input change with debouncing
  const handleLocationChange = (e) => {
    const value = e.target.value;
    setFormData({
      ...formData,
      location: value
    });
    
    // Debounce search
    if (window.locationSearchTimeout) {
      clearTimeout(window.locationSearchTimeout);
    }
    
    window.locationSearchTimeout = setTimeout(() => {
      searchLocation(value);
    }, 500);
  };

  // Select a location from search results
  const selectLocation = (result) => {
    setFormData({
      ...formData,
      location: result.display_name,
      latitude: result.lat,
      longitude: result.lon
    });
    setShowSearchResults(false);
    setSearchResults([]);
  };

  const handleFileChange = (e) => {
    setImageFile(e.target.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      // Create or get user
      let userId;
      
      if (isAuthenticated && user) {
        // Use logged-in user's ID
        userId = user.id;
      } else {
        // Create new user or get existing user
        try {
          const userResponse = await createUser({
            name: formData.name,
            email: formData.email,
            role: 'victim'
          });
          userId = userResponse.data.id;
        } catch (err) {
          // If user already exists, try to get their ID from the error or use a fallback
          console.error('User creation error:', err);
          userId = 1; // Fallback
        }
      }

      // Create report
      const reportData = {
        user_id: userId,
        description: formData.description,
        location: formData.location,
        latitude: formData.latitude ? parseFloat(formData.latitude) : null,
        longitude: formData.longitude ? parseFloat(formData.longitude) : null,
        needs: formData.needs
      };

      const reportResponse = await createReport(reportData);
      const reportId = reportResponse.data.id;

      // Upload image if provided
      if (imageFile) {
        await uploadReportImage(reportId, imageFile);
      }

      setMessage({
        type: 'success',
        text: `Report submitted successfully! Severity assessed as: ${reportResponse.data.severity}`
      });

      // Reset form
      setFormData({
        name: '',
        email: '',
        description: '',
        location: '',
        latitude: '',
        longitude: '',
        needs: ''
      });
      setImageFile(null);
      
    } catch (error) {
      console.error('Error submitting report:', error);
      setMessage({
        type: 'error',
        text: 'Failed to submit report. Please try again.'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="form-container">
        <h2>📢 Report a Disaster</h2>
        
        {message.text && (
          <div className={`alert alert-${message.type}`}>
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Your Name *</label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              placeholder="Enter your full name"
              disabled={isAuthenticated}
              style={isAuthenticated ? { backgroundColor: '#f9fafb', cursor: 'not-allowed' } : {}}
            />
            {isAuthenticated && (
              <small style={{ color: '#10b981', fontSize: '0.875rem', marginTop: '0.25rem', display: 'block' }}>
                ✓ Using your account information
              </small>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="email">Email *</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              placeholder="your.email@example.com"
              disabled={isAuthenticated}
              style={isAuthenticated ? { backgroundColor: '#f9fafb', cursor: 'not-allowed' } : {}}
            />
            {isAuthenticated && (
              <small style={{ color: '#10b981', fontSize: '0.875rem', marginTop: '0.25rem', display: 'block' }}>
                ✓ Using your account email
              </small>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="description">Describe the Situation *</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              required
              placeholder="Please describe what happened in detail. Our AI will analyze the severity."
            />
          </div>

          <div className="form-group">
            <label htmlFor="location">Location *</label>
            <div style={{ position: 'relative' }}>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  type="text"
                  id="location"
                  name="location"
                  value={formData.location}
                  onChange={handleLocationChange}
                  onFocus={() => {
                    if (searchResults.length > 0) {
                      setShowSearchResults(true);
                    }
                  }}
                  required
                  placeholder="Search for a location or use current location"
                  style={{ flex: 1 }}
                />
                <button
                  type="button"
                  onClick={getCurrentLocation}
                  disabled={gettingLocation}
                  style={{
                    padding: '0.75rem 1rem',
                    background: gettingLocation ? '#6b7280' : '#10b981',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: gettingLocation ? 'not-allowed' : 'pointer',
                    fontSize: '1rem',
                    whiteSpace: 'nowrap',
                    transition: 'background-color 0.2s'
                  }}
                  title="Get current device location"
                >
                  {gettingLocation ? '📍 Getting...' : '📍 Use My Location'}
                </button>
              </div>
              
              {/* Search Results Dropdown */}
              {showSearchResults && searchResults.length > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    background: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    marginTop: '0.25rem',
                    maxHeight: '200px',
                    overflowY: 'auto',
                    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
                    zIndex: 1000
                  }}
                >
                  {searchResults.map((result, index) => (
                    <div
                      key={index}
                      onClick={() => selectLocation(result)}
                      style={{
                        padding: '0.75rem',
                        cursor: 'pointer',
                        borderBottom: index < searchResults.length - 1 ? '1px solid #f3f4f6' : 'none',
                        transition: 'background-color 0.2s'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = '#f9fafb';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'white';
                      }}
                    >
                      <div style={{ fontSize: '0.875rem', color: '#1f2937' }}>
                        📍 {result.display_name}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <small style={{ color: '#6b7280', fontSize: '0.875rem', marginTop: '0.25rem', display: 'block' }}>
              Type to search for a location, or click "Use My Location" to get your current position
            </small>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label htmlFor="latitude">Latitude</label>
              <input
                type="number"
                step="any"
                id="latitude"
                name="latitude"
                value={formData.latitude}
                onChange={handleChange}
                placeholder="Auto-filled"
                readOnly
                style={{ backgroundColor: '#f9fafb', cursor: 'not-allowed' }}
              />
            </div>

            <div className="form-group">
              <label htmlFor="longitude">Longitude</label>
              <input
                type="number"
                step="any"
                id="longitude"
                name="longitude"
                value={formData.longitude}
                onChange={handleChange}
                placeholder="Auto-filled"
                readOnly
                style={{ backgroundColor: '#f9fafb', cursor: 'not-allowed' }}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="needs">What do you need? *</label>
            <input
              type="text"
              id="needs"
              name="needs"
              value={formData.needs}
              onChange={handleChange}
              required
              placeholder="e.g., food, water, medical supplies, shelter"
            />
          </div>

          <div className="form-group">
            <label htmlFor="image">Upload Image (optional)</label>
            <input
              type="file"
              id="image"
              accept="image/*"
              onChange={handleFileChange}
            />
          </div>

          <button type="submit" disabled={loading}>
            {loading ? 'Submitting...' : 'Submit Report'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default ReportForm;
