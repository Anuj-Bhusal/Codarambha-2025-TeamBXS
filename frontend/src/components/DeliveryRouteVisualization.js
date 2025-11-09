import React from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

// Custom marker icons
const donorIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const victimIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const officeIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

function DeliveryRouteVisualization({ routeData, donorLocation, victimLocation }) {
  // Debug logging
  console.log('DeliveryRouteVisualization received:', { routeData, donorLocation, victimLocation });
  
  if (!routeData) {
    return (
      <div style={{
        padding: '2rem',
        textAlign: 'center',
        background: '#fff3cd',
        borderRadius: '8px',
        border: '2px solid #ffc107'
      }}>
        <p style={{ color: '#856404', marginBottom: '0.5rem', fontWeight: 'bold' }}>⚠️ No Route Data</p>
        <p style={{ color: '#856404', fontSize: '0.875rem' }}>
          Route data is null or undefined. Make sure the backend API is running.
        </p>
      </div>
    );
  }
  
  if (!routeData.waypoints || routeData.waypoints.length === 0) {
    return (
      <div style={{
        padding: '2rem',
        textAlign: 'center',
        background: '#f8d7da',
        borderRadius: '8px',
        border: '2px solid #f5c6cb'
      }}>
        <p style={{ color: '#721c24', marginBottom: '0.5rem', fontWeight: 'bold' }}>❌ No Waypoints</p>
        <p style={{ color: '#721c24', fontSize: '0.875rem' }}>
          Route data exists but has no waypoints. Check the route calculation.
        </p>
        <details style={{ marginTop: '1rem', textAlign: 'left', fontSize: '0.75rem' }}>
          <summary style={{ cursor: 'pointer', color: '#721c24' }}>View Route Data</summary>
          <pre style={{ 
            background: '#fff', 
            padding: '0.5rem', 
            borderRadius: '4px', 
            overflow: 'auto',
            marginTop: '0.5rem'
          }}>
            {JSON.stringify(routeData, null, 2)}
          </pre>
        </details>
      </div>
    );
  }

  // Extract waypoints for map display
  const waypoints = routeData.waypoints;
  const center = [waypoints[0].latitude, waypoints[0].longitude];
  
  // Create polyline coordinates
  const polylinePositions = waypoints.map(wp => [wp.latitude, wp.longitude]);

  return (
    <div style={{ width: '100%' }}>
      {/* Delivery Summary Card */}
      <div style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        padding: '1.5rem',
        borderRadius: '12px',
        marginBottom: '1.5rem',
        boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
      }}>
        <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.5rem', fontWeight: 'bold' }}>
          🚚 Delivery Route Overview
        </h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          <div style={{ background: 'rgba(255,255,255,0.2)', padding: '1rem', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.875rem', opacity: 0.9 }}>Total Distance</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 'bold', marginTop: '0.25rem' }}>
              {routeData.total_distance_km} km
            </div>
          </div>
          
          <div style={{ background: 'rgba(255,255,255,0.2)', padding: '1rem', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.875rem', opacity: 0.9 }}>Estimated Delivery</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 'bold', marginTop: '0.25rem' }}>
              {routeData.estimated_delivery_days} {routeData.estimated_delivery_days === 1 ? 'Day' : 'Days'}
            </div>
          </div>
          
          <div style={{ background: 'rgba(255,255,255,0.2)', padding: '1rem', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.875rem', opacity: 0.9 }}>Route Type</div>
            <div style={{ fontSize: '1rem', fontWeight: 'bold', marginTop: '0.25rem' }}>
              {routeData.route_type === 'full_logistics' ? '🏢 Via Government Offices' :
               routeData.route_type === 'donor_office_only' ? '🏢 Donor Office' :
               routeData.route_type === 'victim_office_only' ? '🏢 Victim Office' :
               '📍 Direct Route'}
            </div>
          </div>
        </div>

        <div style={{ marginTop: '1rem', fontSize: '0.875rem', opacity: 0.95 }}>
          📦 {routeData.delivery_summary}
        </div>
      </div>

      {/* Interactive Map */}
      <div style={{
        height: '450px',
        borderRadius: '12px',
        overflow: 'hidden',
        border: '3px solid #e5e7eb',
        marginBottom: '1.5rem',
        boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
      }}>
        <MapContainer
          center={center}
          zoom={10}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          {/* Route Polyline */}
          <Polyline
            positions={polylinePositions}
            color="#667eea"
            weight={4}
            opacity={0.7}
            dashArray="10, 10"
          />

          {/* Waypoint Markers */}
          {waypoints.map((waypoint, index) => {
            let icon = officeIcon;
            let markerColor = '#10b981';
            
            if (waypoint.type === 'start') {
              icon = donorIcon;
              markerColor = '#3b82f6';
            } else if (waypoint.type === 'end') {
              icon = victimIcon;
              markerColor = '#ef4444';
            }

            return (
              <Marker
                key={index}
                position={[waypoint.latitude, waypoint.longitude]}
                icon={icon}
              >
                <Popup>
                  <div style={{ minWidth: '200px' }}>
                    <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: 'bold', color: markerColor }}>
                      {waypoint.label}
                    </h4>
                    {waypoint.distance_from_previous && (
                      <p style={{ margin: '4px 0', fontSize: '12px' }}>
                        <strong>Distance from previous:</strong> {waypoint.distance_from_previous} km
                      </p>
                    )}
                    {waypoint.office_details && (
                      <>
                        <p style={{ margin: '4px 0', fontSize: '12px' }}>
                          <strong>Address:</strong> {waypoint.office_details.address}
                        </p>
                        {waypoint.office_details.phone && waypoint.office_details.phone !== 'N/A' && (
                          <p style={{ margin: '4px 0', fontSize: '12px' }}>
                            <strong>Phone:</strong> {waypoint.office_details.phone}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      {/* Delivery Timeline */}
      <div style={{
        background: '#ffffff',
        border: '2px solid #e5e7eb',
        borderRadius: '12px',
        padding: '1.5rem',
        boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
      }}>
        <h3 style={{ margin: '0 0 1.5rem 0', fontSize: '1.25rem', fontWeight: 'bold', color: '#1f2937' }}>
          📅 Delivery Timeline
        </h3>
        
        <div style={{ position: 'relative' }}>
          {routeData.delivery_breakdown && routeData.delivery_breakdown.map((step, index) => (
            <div key={index} style={{ position: 'relative', paddingLeft: '2.5rem', paddingBottom: '1.5rem' }}>
              {/* Timeline dot */}
              <div style={{
                position: 'absolute',
                left: '0',
                top: '0.25rem',
                width: '1.5rem',
                height: '1.5rem',
                borderRadius: '50%',
                background: index === 0 ? '#3b82f6' : 
                           index === routeData.delivery_breakdown.length - 1 ? '#ef4444' : '#10b981',
                border: '3px solid white',
                boxShadow: '0 0 0 2px #e5e7eb',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.75rem',
                color: 'white',
                fontWeight: 'bold'
              }}>
                {index + 1}
              </div>
              
              {/* Timeline line */}
              {index < routeData.delivery_breakdown.length - 1 && (
                <div style={{
                  position: 'absolute',
                  left: '0.65rem',
                  top: '1.75rem',
                  bottom: '-0.5rem',
                  width: '2px',
                  background: '#e5e7eb'
                }} />
              )}
              
              {/* Timeline content */}
              <div style={{
                background: '#f9fafb',
                padding: '0.75rem 1rem',
                borderRadius: '8px',
                border: '1px solid #e5e7eb'
              }}>
                <div style={{ fontSize: '0.875rem', color: '#374151', lineHeight: '1.5' }}>
                  {step}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Waypoint Details */}
      <div style={{
        background: '#f9fafb',
        border: '1px solid #e5e7eb',
        borderRadius: '12px',
        padding: '1.5rem',
        marginTop: '1.5rem'
      }}>
        <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.25rem', fontWeight: 'bold', color: '#1f2937' }}>
          📍 Route Waypoints
        </h3>
        
        <div style={{ display: 'grid', gap: '1rem' }}>
          {waypoints.map((waypoint, index) => (
            <div key={index} style={{
              background: 'white',
              padding: '1rem',
              borderRadius: '8px',
              border: '1px solid #e5e7eb',
              display: 'flex',
              gap: '1rem',
              alignItems: 'flex-start'
            }}>
              <div style={{
                width: '2rem',
                height: '2rem',
                borderRadius: '50%',
                background: waypoint.type === 'start' ? '#3b82f6' :
                           waypoint.type === 'end' ? '#ef4444' : '#10b981',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 'bold',
                flexShrink: 0
              }}>
                {index + 1}
              </div>
              
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 'bold', color: '#1f2937', marginBottom: '0.25rem' }}>
                  {waypoint.label}
                </div>
                <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                  {waypoint.latitude.toFixed(6)}, {waypoint.longitude.toFixed(6)}
                </div>
                {waypoint.distance_from_previous && (
                  <div style={{ fontSize: '0.875rem', color: '#10b981', marginTop: '0.25rem', fontWeight: '500' }}>
                    ➜ {waypoint.distance_from_previous} km from previous point
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Google Maps Link */}
      {routeData.maps_link && (
        <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
          <a
            href={routeData.maps_link}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-block',
              padding: '0.75rem 1.5rem',
              background: '#4285f4',
              color: 'white',
              textDecoration: 'none',
              borderRadius: '8px',
              fontWeight: 'bold',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
              transition: 'background 0.2s'
            }}
            onMouseOver={(e) => e.target.style.background = '#357ae8'}
            onMouseOut={(e) => e.target.style.background = '#4285f4'}
          >
            🗺️ Open in Google Maps
          </a>
        </div>
      )}
    </div>
  );
}

export default DeliveryRouteVisualization;
