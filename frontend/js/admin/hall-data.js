import { api } from './api.js';

export const loadHalls = () => api.get('/halls');
export const createHall = hall => api.post('/halls', hall);
export const updateHall = (id, hall) => api.put(`/halls/${encodeURIComponent(id)}`, hall);
export const updateHallStatus = (id, operationalStatus) =>
  api.patch(`/halls/${encodeURIComponent(id)}/status`, { operationalStatus });
export const deleteHall = id => api.delete(`/halls/${encodeURIComponent(id)}`);
