import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// User endpoints
export const createUser = (userData) => api.post('/users', userData);
export const getUsers = () => api.get('/users');
export const getUser = (userId) => api.get(`/users/${userId}`);

// Report endpoints
export const createReport = (reportData) => api.post('/report', reportData);
export const uploadReportImage = (reportId, file) => {
  const formData = new FormData();
  formData.append('file', file);
  return api.post(`/report/${reportId}/upload`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
};
export const getReports = (verifiedOnly = true) => 
  api.get('/reports', { params: { verified_only: verifiedOnly } });
export const getReport = (reportId) => api.get(`/reports/${reportId}`);
export const verifyReport = (reportId) => api.put(`/reports/${reportId}/verify`);

// Donation endpoints
export const createDonation = (donationData) => api.post('/donate', donationData);
export const getDonations = () => api.get('/donations');
export const getDonation = (donationId) => api.get(`/donations/${donationId}`);
export const updateDonationStatus = (donationId, status) => 
  api.put(`/update_status/${donationId}`, null, { params: { status } });

// AI Distribution endpoint
export const getRecommendedReport = (items, amount = 0) => 
  api.post('/donations/recommend-report', null, { 
    params: { items, amount } 
  });

// Inventory endpoints
export const getInventory = (status = null) => 
  api.get('/inventory', status ? { params: { status } } : {});
export const getInventorySummary = () => api.get('/inventory/summary');
export const distributeInventory = (inventoryId, reportId) =>
  api.post(`/inventory/distribute/${inventoryId}`, null, { params: { report_id: reportId } });

// Location & Delivery endpoints
export const getNearbyGovernmentOffices = (latitude, longitude, radiusKm = 5) =>
  api.get('/location/government-offices', { params: { latitude, longitude, radius_km: radiusKm } });
export const findCollectionPoint = (donorLatitude, donorLongitude, reportId) =>
  api.post('/location/find-collection-point', null, { 
    params: { donor_latitude: donorLatitude, donor_longitude: donorLongitude, report_id: reportId }
  });
export const getDeliveryInstructions = (donationId) =>
  api.get(`/location/delivery-instructions/${donationId}`);
export const calculateDeliveryRoute = (donorLat, donorLon, victimLat, victimLon, findDonorOffice = true, findVictimOffice = true) =>
  api.post('/location/calculate-delivery-route', null, {
    params: {
      donor_latitude: donorLat,
      donor_longitude: donorLon,
      victim_latitude: victimLat,
      victim_longitude: victimLon,
      find_donor_office: findDonorOffice,
      find_victim_office: findVictimOffice
    }
  });
export const getVictimCollectionOffice = (reportId) =>
  api.get(`/location/victim-collection-office/${reportId}`);

// AI analysis endpoint
export const analyzeSeverity = (text) => api.post('/analyze_severity', { text });

export default api;
