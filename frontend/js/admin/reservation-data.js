import { api } from './api.js';

export const loadReservations = () => api.get('/reservations');
export const createReservation = reservation => api.post('/reservations', reservation);
export const updateReservation = (id, reservation) =>
  api.put(`/reservations/${encodeURIComponent(id)}`, reservation);
export const updateReservationStatus = (id, status, reason = '') =>
  api.patch(`/reservations/${encodeURIComponent(id)}/status`, { status, reason });

export function checkReservationAvailability({ hallId, eventDate, startTime, endTime, excludeReservationId }) {
  const params = new URLSearchParams({ hallId, date: eventDate, startTime, endTime });
  if (excludeReservationId) params.set('excludeReservationId', excludeReservationId);
  return api.get(`/reservations/availability?${params}`);
}
