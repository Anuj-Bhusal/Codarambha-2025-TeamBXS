import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icons in React-Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

// Custom icons for different marker types
const userIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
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

function LocationMarker({ position, setPosition, markerLabel }) {
  const map = useMapEvents({
    click(e) {
      setPosition({
        latitude: e.latlng.lat,
        longitude: e.latlng.lng
      });
      map.flyTo(e.latlng, map.getZoom());
    },
  });

  return position === null ? null : (
    <Marker position={[position.latitude, position.longitude]} icon={userIcon}>
      <Popup>{markerLabel || 'Selected Location'}</Popup>
    </Marker>
  );
}

function LocationPicker({ 
  onLocationSelect, 
  initialLocation = null, 
  height = '400px',
  markerLabel = 'Your Location',
  showConfirmButton = true
}) {
  const [position, setPosition] = useState(initialLocation);
  const [locationName, setLocationName] = useState('');
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [governmentOffices, setGovernmentOffices] = useState([]);

  // Default center (Kathmandu, Nepal)
  const defaultCenter = {
    latitude: 27.7172,
    longitude: 85.3240
  };

  const center = position || initialLocation || defaultCenter;

  // Load government offices
  useEffect(() => {
    // These are the government offices from your backend
    const offices = [
      { id: 1, name: "Central Government Office - Kathmandu", latitude: 27.7172, longitude: 85.3240, address: "Singha Durbar, Kathmandu", phone: "+977-1-4211000" },
      { id: 2, name: "Regional Government Office - Pokhara", latitude: 28.2096, longitude: 83.9856, address: "Pokhara Metropolitan City", phone: "+977-61-520000" },
      { id: 3, name: "Regional Government Office - Biratnagar", latitude: 26.4525, longitude: 87.2718, address: "Biratnagar Metropolitan City", phone: "+977-21-520000" },
      { id: 4, name: "Regional Government Office - Birgunj", latitude: 27.0104, longitude: 84.8794, address: "Birgunj Metropolitan City", phone: "+977-51-520000" },
      { id: 5, name: "Regional Government Office - Dhangadhi", latitude: 28.6974, longitude: 80.5861, address: "Dhangadhi Sub-Metropolitan City", phone: "+977-91-520000" }
    ];
    setGovernmentOffices(offices);
  }, []);

  // Update location name when position changes
  useEffect(() => {
    if (position) {
      reverseGeocode(position.latitude, position.longitude);
    }
  }, [position]);

  const reverseGeocode = async (lat, lon) => {
    setIsGeocoding(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`
      );
      const data = await response.json();
      const name = data.display_name || `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
      setLocationName(name);
    } catch (error) {
      console.error('Geocoding error:', error);
      setLocationName(`${lat.toFixed(4)}, ${lon.toFixed(4)}`);
    } finally {
      setIsGeocoding(false);
    }
  };

  const handleConfirmLocation = () => {
    if (position && onLocationSelect) {
      onLocationSelect({
        latitude: position.latitude,
        longitude: position.longitude,
        name: locationName
      });
    }
  };

  const useMyLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const newPos = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude
          };
          setPosition(newPos);
        },
        (error) => {
          alert('Unable to get your location. Please select manually on the map.');
          console.error(error);
        }
      );
    } else {
      alert('Geolocation is not supported by your browser.');
    }
  };

  return (
    <div style={{ width: '100%' }}>
      <div style={{ marginBottom: '15px', display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
        <button
          onClick={useMyLocation}
          style={{
            padding: '10px 20px',
            backgroundColor: '#28a745',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: 'bold'
          }}
        >
          📍 Use My Current Location
        </button>
        <span style={{ fontSize: '14px', color: '#666' }}>
          or click anywhere on the map to select
        </span>
      </div>

      {position && (
        <div style={{
          padding: '12px',
          backgroundColor: '#e8f5e9',
          borderRadius: '8px',
          marginBottom: '15px',
          border: '1px solid #4caf50'
        }}>
          <div style={{ fontWeight: 'bold', marginBottom: '5px', color: '#2e7d32' }}>
            Selected Location:
          </div>
          <div style={{ fontSize: '14px', color: '#1b5e20' }}>
            {isGeocoding ? 'Getting location name...' : locationName}
          </div>
          <div style={{ fontSize: '12px', color: '#558b2f', marginTop: '5px' }}>
            Coordinates: {position.latitude.toFixed(6)}, {position.longitude.toFixed(6)}
          </div>
          {showConfirmButton && (
            <button
              onClick={handleConfirmLocation}
              style={{
                marginTop: '10px',
                padding: '8px 16px',
                backgroundColor: '#2e7d32',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: 'bold',
                width: '100%'
              }}
            >
              ✅ Confirm Location
            </button>
          )}
        </div>
      )}

      <div style={{
        height: height,
        borderRadius: '10px',
        overflow: 'hidden',
        border: '2px solid #ddd',
        position: 'relative'
      }}>
        <MapContainer
          center={[center.latitude, center.longitude]}
          zoom={13}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          <LocationMarker 
            position={position} 
            setPosition={setPosition}
            markerLabel={markerLabel}
          />

          {governmentOffices.map((office, index) => (
            <Marker
              key={index}
              position={[office.latitude, office.longitude]}
              icon={officeIcon}
            >
              <Popup>
                <div style={{ maxWidth: '200px' }}>
                  <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#2e7d32' }}>
                    🏢 {office.name}
                  </h4>
                  <p style={{ margin: '4px 0', fontSize: '12px' }}>
                    <strong>Address:</strong> {office.address}
                  </p>
                  {office.phone && office.phone !== 'N/A' && (
                    <p style={{ margin: '4px 0', fontSize: '12px' }}>
                      <strong>Phone:</strong> {office.phone}
                    </p>
                  )}
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      <div style={{ marginTop: '10px', fontSize: '12px', color: '#666', textAlign: 'center' }}>
        💡 Tip: Click on the map to select your location, then click "Confirm Location" button
      </div>
    </div>
  );
}

export default LocationPicker;
