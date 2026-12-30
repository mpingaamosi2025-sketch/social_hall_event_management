export function timeToMinutes(time) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(String(time))) return null;
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

export function dateTimeValue(date, time) {
  const dateTime = new Date(`${date}T${time}:00`);
  return Number.isNaN(dateTime.getTime()) ? null : dateTime.getTime();
}

export function validateSameDaySchedule(date, startTime, endTime) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date))) return 'Enter a valid event date.';
  const parsedDate = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
    return 'Enter a valid event date.';
  }
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  if (start === null || end === null) return 'Enter valid start and end times.';
  if (end <= start) return 'End time must be after start time on the same day.';
  return '';
}

export function occupiedInterval(reservation) {
  const start = dateTimeValue(reservation.eventDate, reservation.startTime);
  const end = dateTimeValue(reservation.eventDate, reservation.endTime);
  if (start === null || end === null) return null;
  const preparation = Math.max(0, Number(reservation.preparationMinutes || 0));
  return { start, end: end + preparation * 60 * 1000 };
}

export function findConfirmedConflict(reservations, candidate, excludedId = '') {
  const candidateStart = dateTimeValue(candidate.eventDate, candidate.startTime);
  const candidateEnd = dateTimeValue(candidate.eventDate, candidate.endTime);
  if (candidateStart === null || candidateEnd === null) return null;
  const preparation = Math.max(0, Number(candidate.preparationMinutes || 0));
  const candidateOccupiedEnd = candidateEnd + preparation * 60 * 1000;

  for (const reservation of reservations) {
    if (reservation.id === excludedId || reservation.status !== 'Confirmed') continue;
    if (reservation.hallId !== candidate.hallId) continue;
    const existing = occupiedInterval(reservation);
    if (!existing) continue;
    if (candidateStart < existing.end && candidateOccupiedEnd > existing.start) return reservation;
  }
  return null;
}

export function findPendingOverlap(reservations, candidate, excludedId = '') {
  const candidateStart = dateTimeValue(candidate.eventDate, candidate.startTime);
  const candidateEnd = dateTimeValue(candidate.eventDate, candidate.endTime);
  if (candidateStart === null || candidateEnd === null) return null;
  const candidateEndOccupied = candidateEnd + Math.max(0, Number(candidate.preparationMinutes || 0)) * 60 * 1000;

  for (const reservation of reservations) {
    if (reservation.id === excludedId || reservation.status !== 'Pending') continue;
    if (reservation.hallId !== candidate.hallId) continue;
    const existing = occupiedInterval(reservation);
    if (!existing) continue;
    if (candidateStart < existing.end && candidateEndOccupied > existing.start) return reservation;
  }
  return null;
}

export function preparationCompletion(reservation) {
  const end = dateTimeValue(reservation.eventDate, reservation.endTime);
  if (end === null) return null;
  return new Date(end + Math.max(0, Number(reservation.preparationMinutes || 0)) * 60 * 1000);
}

export function formatTime(date) {
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }).format(date);
}
