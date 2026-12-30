import { navigateToPage, pageRoute } from './page-navigation.js';
import { api } from './api.js';

const iconPaths = {
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  building: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 21v-4h6v4M8 7h1m6 0h1M8 11h1m6 0h1"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 4h.01M12 14h.01M16 14h.01M8 18h.01"/>',
  sparkles: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  wallet: '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18m-5 5h2M6 5V3h12v2"/>',
  chart: '<path d="M3 3v18h18M8 15l4-4 3 3 6-7"/><path d="M17 7h4v4"/>',
  'user-group': '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2"/><path d="M3 20v-1a6 6 0 0 1 12 0v1Zm13-5a4 4 0 0 1 5 4v1h-3"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z" transform="translate(-1 -1)"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  filter: '<path d="M4 7h16M7 12h10m-7 5h4"/><circle cx="8" cy="7" r="1"/><circle cx="15" cy="12" r="1"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  'building-plus': '<path d="M4 21V4a1 1 0 0 1 1-1h11v18M2 21h20M8 7h.01M12 7h.01M8 11h.01M12 11h.01M8 15h.01M12 15h.01"/><path d="M19 11v6m-3-3h6"/>',
  'calendar-plus': '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m9 4v6m-3-3h6"/>',
  'user-plus': '<path d="M15 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6m-3-3h6"/>',
  'file-chart': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 17l3-3 2 2 3-4"/>',
  layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M9 9h12"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
};

function icon(name, className = '') {
  const drawing = iconPaths[name] || iconPaths.layout;
  return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${drawing}</svg>`;
}

function localDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function shiftDate(date, days) {
  const shifted = new Date(date);
  shifted.setDate(shifted.getDate() + days);
  return shifted;
}

function dateLabel(dateString, options = { month: 'short', day: 'numeric' }) {
  return new Intl.DateTimeFormat('en-TZ', options).format(new Date(`${dateString}T12:00:00`));
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function money(value) {
  return new Intl.NumberFormat('en-TZ', { maximumFractionDigits: 0 }).format(value);
}

const today = new Date();
let halls = [];
let reservations = [];
let events = [];
let pendingRequests = [];
let payments = [];
let customers = [];
const statsTemplate = [
  { key: 'halls', title: 'Total Social Halls', icon: 'building', tone: 'blue', foot: 'Active venues' },
  { key: 'confirmed', title: 'Confirmed Reservations', icon: 'calendar', tone: 'green', foot: 'In selected period' },
  { key: 'pending', title: 'Pending Reservation Requests', icon: 'clock', tone: 'amber', foot: 'Awaiting review' },
  { key: 'upcoming', title: 'Upcoming Events', icon: 'sparkles', tone: 'violet', foot: 'Confirmed events' },
  { key: 'payments', title: 'Payments Recorded', icon: 'wallet', tone: 'teal', foot: 'Ledger entries in range' },
  { key: 'customers', title: 'Registered Customers', icon: 'users', tone: 'rose', foot: 'Database profiles' }
];
const elements = {
  sidebar: document.querySelector('#sidebar'),
  scrim: document.querySelector('[data-close-drawer]'),
  stats: document.querySelector('#stats-grid'),
  hallFilter: document.querySelector('#hall-filter'),
  dateFrom: document.querySelector('#date-from'),
  dateTo: document.querySelector('#date-to'),
  hallBody: document.querySelector('#hall-table-body'),
  eventBody: document.querySelector('#events-table-body'),
  approvals: document.querySelector('#approval-list'),
  pendingCount: document.querySelector('#pending-count'),
  search: document.querySelector('#global-search'),
  searchResults: document.querySelector('#search-results'),
  chart: document.querySelector('#revenue-chart'),
  revenueTotal: document.querySelector('#revenue-total'),
  activity: document.querySelector('#activity-list'),
  dialog: document.querySelector('#action-dialog'),
  dialogContent: document.querySelector('#dialog-content'),
  availabilityContext: document.querySelector('#availability-context')
};

function inRange(date, from, to) {
  return date >= from && date <= to;
}

function selectedHall(hallId) {
  return elements.hallFilter.value === 'all' || elements.hallFilter.value === hallId;
}

function selectedRange() {
  return { from: elements.dateFrom.value, to: elements.dateTo.value };
}

function filteredEvents() {
  const { from, to } = selectedRange();
  return events.filter(event => selectedHall(event.hallId) && inRange(event.date, from, to));
}

function filteredRequests() {
  const { from, to } = selectedRange();
  return pendingRequests.filter(request => selectedHall(request.hallId) && inRange(request.date, from, to));
}

function renderHallFilter() {
  const selected = elements.hallFilter.value || 'all';
  elements.hallFilter.innerHTML = `<option value="all">All Halls</option>${halls.map(hall => `<option value="${hall.id}">${escapeHtml(hall.name)}</option>`).join('')}`;
  elements.hallFilter.value = halls.some(hall => hall.id === selected) || selected === 'all' ? selected : 'all';
}

function renderStats() {
  const visibleEvents = filteredEvents();
  const visibleRequests = filteredRequests();
  const { from, to } = selectedRange();
  const visiblePayments = payments.filter(payment => selectedHall(payment.hallId || reservations.find(item => item.id === payment.reservationId)?.hallId)
    && inRange(payment.date, from, to));
  const totals = {
    halls: halls.filter(hall => hall.state === 'active' && selectedHall(hall.id)).length,
    confirmed: visibleEvents.length,
    pending: visibleRequests.length,
    upcoming: visibleEvents.filter(isUpcomingEvent).length,
    payments: visiblePayments.reduce((total, item) => total + Number(item.amount), 0),
    customers: customers.length
  };
  elements.stats.innerHTML = statsTemplate.map(stat => {
    const value = stat.key === 'payments' ? `TZS ${money(totals[stat.key])}` : money(totals[stat.key]);
    return `<article class="stat-card"><div class="stat-top"><span class="stat-title">${stat.title}</span><span class="stat-icon ${stat.tone}">${icon(stat.icon)}</span></div><strong class="stat-value">${value}</strong><div class="stat-foot"><span class="neutral">•</span>${stat.foot}</div></article>`;
  }).join('');
}

function minutes(time) {
  const [hours, mins] = time.split(':').map(Number);
  return hours * 60 + mins;
}

function isUpcomingEvent(event) {
  const currentDate = localDate(new Date());
  if (event.date > currentDate) return true;
  if (event.date < currentDate) return false;
  const now = new Date();
  return minutes(event.start) > now.getHours() * 60 + now.getMinutes();
}

function displayTime(time) {
  return new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(new Date(`2000-01-01T${time}:00`));
}

function focusDate() {
  const nowText = localDate(today);
  const { from, to } = selectedRange();
  if (inRange(nowText, from, to)) return nowText;
  return from;
}

function availabilityFor(hall, date, snapshotMinutes = 10 * 60 + 30) {
  if (hall.state !== 'active') return { status: hall.state, schedule: hall.state === 'maintenance' ? 'Maintenance in progress' : 'Not currently in service' };
  const scheduled = events
    .filter(event => event.hallId === hall.id && event.date === date)
    .sort((left, right) => left.start.localeCompare(right.start));
  const current = scheduled.find(event => {
    const start = minutes(event.start);
    const end = minutes(event.end);
    if (snapshotMinutes >= start && snapshotMinutes < end) return true;
    return snapshotMinutes >= end && snapshotMinutes < end + hall.prepMinutes;
  });
  if (current) {
    const end = minutes(current.end);
    if (snapshotMinutes >= end) {
      const prepEnd = end + hall.prepMinutes;
      return { status: 'preparation', schedule: `Preparation until ${displayTime(`${String(Math.floor(prepEnd / 60) % 24).padStart(2, '0')}:${String(prepEnd % 60).padStart(2, '0')}`)}` };
    }
    return { status: 'occupied', schedule: `${displayTime(current.start)}–${displayTime(current.end)}` };
  }
  const next = scheduled.find(event => minutes(event.start) > snapshotMinutes);
  if (next) return { status: 'reserved', schedule: `Reserved ${displayTime(next.start)}–${displayTime(next.end)}` };
  return { status: 'available', schedule: scheduled.length ? 'Available for the rest of the day' : 'No events scheduled' };
}

function renderHalls() {
  const date = focusDate();
  elements.availabilityContext.textContent = `Status snapshot at 10:30 · ${dateLabel(date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}`;
  const visibleHalls = halls.filter(hall => selectedHall(hall.id));
  if (!visibleHalls.length) {
    elements.hallBody.innerHTML = '<tr><td class="empty-row" colspan="5">No halls match this filter.</td></tr>';
    return;
  }
  elements.hallBody.innerHTML = visibleHalls.map(hall => {
    const availability = availabilityFor(hall, date);
    const status = availability.status.charAt(0).toUpperCase() + availability.status.slice(1);
    return `<tr><td><span class="hall-name"><span class="hall-thumb">${icon('building')}</span>${escapeHtml(hall.name)}</span></td><td>${money(hall.capacity)} guests</td><td><span class="status-pill ${availability.status}">${status}</span></td><td>${escapeHtml(availability.schedule)}</td><td><button class="table-action" type="button" data-hall-details="${hall.id}">View details</button></td></tr>`;
  }).join('');
}

function renderEvents() {
  const visible = filteredEvents().filter(isUpcomingEvent).sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start)).slice(0, 6);
  if (!visible.length) {
    elements.eventBody.innerHTML = '<tr><td class="empty-row" colspan="6">No upcoming events match the selected date and hall filters.</td></tr>';
    return;
  }
  elements.eventBody.innerHTML = visible.map(event => {
    const hall = halls.find(item => item.id === event.hallId);
    return `<tr><td class="event-date">${dateLabel(event.date)}<small>${dateLabel(event.date, { weekday: 'short' })}</small></td><td class="event-name">${escapeHtml(event.name)}<span class="event-type">${escapeHtml(event.type)}</span></td><td>${escapeHtml(hall?.name || 'Unknown hall')}</td><td>${escapeHtml(event.customer)}</td><td>${displayTime(event.start)}–${displayTime(event.end)}</td><td><span class="event-pill">Confirmed</span></td></tr>`;
  }).join('');
}

function renderApprovals() {
  const visible = filteredRequests();
  elements.pendingCount.textContent = visible.length;
  if (!visible.length) {
    elements.approvals.innerHTML = '<div class="empty-state">No pending requests for these filters.</div>';
    return;
  }
  elements.approvals.innerHTML = visible.map(request => {
    const hall = halls.find(item => item.id === request.hallId);
    return `<div class="approval-item"><div class="approval-top"><strong>${escapeHtml(request.name)}</strong><span class="status-pill preparation">Pending</span></div><div class="approval-meta">${escapeHtml(request.customer)} · ${escapeHtml(hall?.name || 'Unknown hall')}<br>${dateLabel(request.date, { weekday: 'short', month: 'short', day: 'numeric' })} · ${displayTime(request.start)}–${displayTime(request.end)}</div><div class="approval-actions"><button class="table-action" type="button" data-request-details="${request.id}">View request</button><button class="table-action" type="button" data-approve-request="${request.id}">Approve</button><button class="table-action" type="button" data-reject-request="${request.id}">Reject</button></div></div>`;
  }).join('');
}

function renderActivity() {
  const items = [
    ...reservations.map(item => ({
      timestamp: item.updatedAt || item.createdAt,
      icon: item.status === 'Confirmed' ? 'check' : 'calendar-plus',
      tone: item.status === 'Confirmed' ? 'green' : 'blue',
      title: `Reservation ${item.status.toLowerCase()}`,
      detail: `${item.customerName} · ${item.eventName}`
    })),
    ...payments.map(item => ({
      timestamp: item.createdAt || item.date,
      icon: 'wallet',
      tone: 'violet',
      title: 'Payment ledger entry recorded',
      detail: `TZS ${money(item.amount)} · ${item.customerName}`
    }))
  ].sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp))).slice(0, 4);
  elements.activity.innerHTML = items.length
    ? items.map(item => `<div class="activity-item"><span class="activity-icon ${item.tone}">${icon(item.icon)}</span><div class="activity-copy"><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.detail)}</span></div></div>`).join('')
    : '<div class="empty-state">No recent reservations or ledger entries.</div>';
}

function revenuePoints(period) {
  const range = selectedRange();
  let start;
  let end;
  if (period === 'This Month') {
    start = new Date(today.getFullYear(), today.getMonth(), 1);
    end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  } else if (period === 'Last Month') {
    start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    end = new Date(today.getFullYear(), today.getMonth(), 0);
  } else if (period === 'Last 6 Months') {
    start = new Date(today.getFullYear(), today.getMonth() - 5, 1);
    end = today;
  } else if (period === 'Custom Range') {
    start = new Date(`${range.from}T12:00:00`);
    end = new Date(`${range.to}T12:00:00`);
  } else {
    start = new Date(today.getFullYear(), 0, 1);
    end = new Date(today.getFullYear(), 11, 31);
  }
  const count = period === 'This Month' || period === 'Last Month' ? 5 : 12;
  const labels = Array.from({ length: count }, (_, index) => {
    if (count === 5) return `Week ${index + 1}`;
    return new Intl.DateTimeFormat('en', { month: 'short' }).format(new Date(start.getFullYear(), start.getMonth() + index, 1));
  });
  const values = Array(count).fill(0);
  for (const payment of payments) {
    if (payment.date < localDate(start) || payment.date > localDate(end)) continue;
    const date = new Date(`${payment.date}T12:00:00`);
    const index = count === 5 ? Math.min(4, Math.floor((date.getDate() - 1) / 7)) : (date.getFullYear() - start.getFullYear()) * 12 + date.getMonth() - start.getMonth();
    if (index >= 0 && index < count) values[index] += Number(payment.amount);
  }
  return { labels, values };
}

function renderChart() {
  const period = document.querySelector('#revenue-period').value;
  const { labels, values } = revenuePoints(period);
  const width = 760;
  const height = 240;
  const padding = { top: 16, right: 12, bottom: 30, left: 48 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const max = Math.ceil(Math.max(...values) / 5000000) * 5000000 || 5000000;
  const coordinates = values.map((value, index) => ({
    x: padding.left + (labels.length === 1 ? chartWidth / 2 : index * chartWidth / (labels.length - 1)),
    y: padding.top + chartHeight - (value / max) * chartHeight
  }));
  const points = coordinates.map(point => `${point.x},${point.y}`).join(' ');
  const area = `${padding.left},${padding.top + chartHeight} ${points} ${padding.left + chartWidth},${padding.top + chartHeight}`;
  const grid = Array.from({ length: 4 }, (_, index) => {
    const y = padding.top + index * chartHeight / 3;
    const amount = max * (1 - index / 3);
    return `<line class="chart-gridline" x1="${padding.left}" y1="${y}" x2="${width - padding.right}" y2="${y}"/><text class="chart-label" x="${padding.left - 7}" y="${y + 3}" text-anchor="end">${amount === 0 ? '0' : `${Math.round(amount / 1000000)}m`}</text>`;
  }).join('');
  const labelsSvg = labels.map((label, index) => `<text class="chart-label" x="${coordinates[index].x}" y="${height - 6}" text-anchor="middle">${escapeHtml(label)}</text>`).join('');
  const dots = coordinates.map((point, index) => `<circle class="chart-point" cx="${point.x}" cy="${point.y}" r="4"><title>${escapeHtml(labels[index])}: TZS ${money(values[index])}</title></circle>`).join('');
  elements.chart.innerHTML = `<defs><linearGradient id="chart-gradient" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#C69C6D" stop-opacity=".18"/><stop offset="100%" stop-color="#C69C6D" stop-opacity="0"/></linearGradient></defs>${grid}<polygon class="chart-area" points="${area}"/><polyline class="chart-line" points="${points}"/>${dots}${labelsSvg}`;
  elements.revenueTotal.textContent = `TZS ${money(values.reduce((sum, value) => sum + value, 0))}`;
}

function renderDashboard() {
  renderStats();
  renderHalls();
  renderEvents();
  renderApprovals();
  renderChart();
}

function showToast(message, type = '') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`.trim();
  toast.textContent = message;
  document.querySelector('#toast-region').append(toast);
  window.setTimeout(() => toast.remove(), 3500);
}

function openDialog(title, description, body, options = {}) {
  elements.dialogContent.innerHTML = `<div class="dialog-content"><div class="eyebrow">${options.eyebrow || 'SHEMS PROTOTYPE'}</div><h2 id="dialog-title">${escapeHtml(title)}</h2><p>${escapeHtml(description)}</p>${body}</div>`;
  elements.dialog.showModal();
}

function closeDialog() {
  if (elements.dialog.open) elements.dialog.close();
}

function showHallDetails(hallId) {
  const hall = halls.find(item => item.id === hallId);
  if (!hall) return;
  const availability = availabilityFor(hall, focusDate());
  openDialog(hall.name, 'Hall information and selected-date availability.', `<div class="detail-grid"><span>Capacity<strong>${money(hall.capacity)} guests</strong></span><span>Status<strong>${availability.status.charAt(0).toUpperCase() + availability.status.slice(1)}</strong></span><span>Preparation interval<strong>${hall.prepMinutes} minutes</strong></span><span>Schedule<strong>${escapeHtml(availability.schedule)}</strong></span></div><div class="dialog-actions"><button type="button" data-close-dialog>Close</button></div>`);
}

function showRequestDetails(requestId) {
  const request = pendingRequests.find(item => item.id === requestId);
  if (!request) return;
  const hall = halls.find(item => item.id === request.hallId);
  openDialog(request.name, 'Pending reservation request from the SHEMS database.', `<div class="detail-grid"><span>Customer<strong>${escapeHtml(request.customer)}</strong></span><span>Hall<strong>${escapeHtml(hall?.name || 'Unknown hall')}</strong></span><span>Requested date<strong>${dateLabel(request.date, { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' })}</strong></span><span>Requested time<strong>${displayTime(request.start)}–${displayTime(request.end)}</strong></span></div><div class="dialog-actions"><button type="button" data-close-dialog>Close</button><button class="danger-button" type="button" data-dialog-reject="${request.id}">Reject</button><button class="primary-button" type="button" data-dialog-approve="${request.id}">Approve</button></div>`);
}

async function resolveRequest(requestId, approved) {
  const request = reservations.find(item => item.id === requestId && item.status === 'Pending');
  if (!request) return;
  const reason = approved ? '' : window.prompt('Enter a reason for rejecting this reservation:')?.trim();
  if (!approved && !reason) {
    showToast('A rejection reason is required.', 'error');
    return;
  }
  try {
    const updated = await api.patch(`/reservations/${encodeURIComponent(requestId)}/status`, { status: approved ? 'Confirmed' : 'Rejected', reason });
    reservations = reservations.map(item => item.id === updated.id ? updated : item);
    pendingRequests = reservations.filter(item => item.status === 'Pending').map(item => ({
      id: item.id, name: item.eventName, customer: item.customerName, hallId: item.hallId,
      date: item.eventDate, start: item.startTime, end: item.endTime
    }));
    events = reservations.filter(item => item.status === 'Confirmed').map(item => ({
      id: item.id, date: item.eventDate, name: item.eventName, type: item.eventType,
      hallId: item.hallId, customer: item.customerName, start: item.startTime, end: item.endTime, status: item.status
    }));
    renderActivity();renderDashboard();closeDialog();
    showToast(`Reservation ${approved ? 'approved' : 'rejected'}.`);
  } catch (error) {
    showToast(`Could not update reservation: ${error.message}`, 'error');
  }
}

function quickActionDialog(action) {
  const fields = {
    'Add New Hall': [
      ['Hall name', 'text', 'hall-name', 'e.g. Conference Hall'],
      ['Guest capacity', 'number', 'hall-capacity', 'e.g. 120'],
      ['Preparation interval (minutes)', 'number', 'hall-preparation', 'e.g. 60']
    ],
    'New Reservation': [
      ['Event name', 'text', 'event-name', 'e.g. Family celebration'],
      ['Customer name', 'text', 'customer-name', 'Full name'],
      ['Event date', 'date', 'event-date', ''],
      ['Social hall', 'select', 'event-hall', '']
    ],
    'Add Customer': [
      ['Customer name', 'text', 'customer-name', 'Full name'],
      ['Email address', 'email', 'customer-email', 'name@example.com'],
      ['Phone number', 'tel', 'customer-phone', '+255']
    ],
    'Generate Report': [
      ['Report period', 'select', 'report-period', '']
    ]
  }[action] || [];
  let html = `<form class="dialog-form" data-action-form="${escapeHtml(action)}" novalidate>`;
  for (const [label, type, id, placeholder] of fields) {
    if (type === 'select' && id === 'event-hall') {
      html += `<label for="${id}">${label}<select id="${id}" name="${id}" required><option value="">Select a hall</option>${halls.filter(hall => hall.state === 'active').map(hall => `<option value="${hall.id}">${escapeHtml(hall.name)}</option>`).join('')}</select></label>`;
    } else if (type === 'select' && id === 'report-period') {
      html += `<label for="${id}">${label}<select id="${id}" name="${id}" required><option value="">Select a period</option><option>This Month</option><option>Last Month</option><option>Last 6 Months</option><option>This Year</option><option>Custom Range</option></select></label>`;
    } else {
      html += `<label for="${id}">${label}<input id="${id}" name="${id}" type="${type}" ${type === 'number' ? 'min="1" step="1"' : ''} placeholder="${escapeHtml(placeholder)}" required></label>`;
    }
  }
  if (action === 'New Reservation') {
    html += `<label for="event-start">Start time<input id="event-start" name="event-start" type="time" required></label><label for="event-end">End time<input id="event-end" name="event-end" type="time" required></label>`;
  }
  html += '<div class="dialog-actions"><button type="button" data-close-dialog>Cancel</button><button class="primary-button" type="submit">Continue</button></div></form>';
  openDialog(action, action === 'Generate Report' ? 'Choose a reporting period. This demo will not create or export a real report.' : 'Prototype form · sample information stays in this browser session.', html);
}

function handleQuickAction(action) {
  if (action === 'Add New Hall') {
    window.location.href = './add-hall.html';
    return;
  }
  if (action === 'New Reservation') {
    window.location.href = './add-reservation.html';
    return;
  }
  if (action === 'Add Customer') {
    window.location.href = './modules.html?module=customers&add=1';
    return;
  }
  if (action === 'Generate Report') {
    navigateToPage('Reports & Analytics');
    return;
  }
  quickActionDialog(action);
}

function renderSearchResults(query) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    elements.searchResults.hidden = true;
    return;
  }
  const matches = [
    ...halls.filter(hall => hall.name.toLowerCase().includes(normalized)).map(hall => ({ label: hall.name, kind: 'Social hall', action: () => showHallDetails(hall.id) })),
    ...events.filter(event => `${event.name} ${event.customer} ${event.type}`.toLowerCase().includes(normalized)).map(event => ({ label: event.name, kind: 'Event', action: () => openDialog(event.name, 'Confirmed event details.', `<div class="detail-grid"><span>Customer<strong>${escapeHtml(event.customer)}</strong></span><span>Hall<strong>${escapeHtml(halls.find(hall => hall.id === event.hallId)?.name || '')}</strong></span><span>Date<strong>${dateLabel(event.date, { month: 'long', day: 'numeric', year: 'numeric' })}</strong></span><span>Time<strong>${displayTime(event.start)}–${displayTime(event.end)}</strong></span></div><div class="dialog-actions"><button type="button" data-close-dialog>Close</button></div>`) })),
    ...pendingRequests.filter(request => `${request.name} ${request.customer}`.toLowerCase().includes(normalized)).map(request => ({ label: request.name, kind: 'Reservation request', action: () => showRequestDetails(request.id) }))
  ].slice(0, 7);
  elements.searchResults.hidden = false;
  elements.searchResults.innerHTML = matches.length
    ? matches.map((match, index) => `<button class="search-result" type="button" data-search-result="${index}"><span>${escapeHtml(match.label)}</span><small>${escapeHtml(match.kind)}</small></button>`).join('')
    : '<div class="empty-state">No matching records.</div>';
  elements.searchResults._matches = matches;
}

function closeMenus(except = '') {
  document.querySelectorAll('[data-menu]').forEach(menu => {
    if (menu.dataset.menu !== except) menu.hidden = true;
  });
  document.querySelectorAll('[data-menu-trigger]').forEach(trigger => {
    if (trigger.dataset.menuTrigger !== except) trigger.setAttribute('aria-expanded', 'false');
  });
}

function setPage(page) {
  if (page !== 'Dashboard' && pageRoute(page)) {
    navigateToPage(page);
    return;
  }
  const dashboard = page === 'Dashboard';
  document.querySelectorAll('[data-page]').forEach(button => {
    if (button.classList.contains('nav-item')) {
      const active = button.dataset.page === page;
      button.classList.toggle('active', active);
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
  });
  document.querySelector('#page-title').textContent = page;
  document.querySelector('#breadcrumb-current').textContent = page;
  document.querySelector('#dashboard-view').hidden = !dashboard;
  document.querySelector('#placeholder-view').hidden = dashboard;
  document.querySelector('#placeholder-title').textContent = page;
  elements.sidebar.classList.remove('mobile-open');
  elements.scrim.hidden = true;
}

function toggleSidebar() {
  if (window.matchMedia('(max-width: 650px)').matches) {
    const open = !elements.sidebar.classList.contains('mobile-open');
    elements.sidebar.classList.toggle('mobile-open', open);
    elements.scrim.hidden = !open;
    document.querySelector('[data-toggle-sidebar]').setAttribute('aria-expanded', String(open));
    return;
  }
  const collapsed = elements.sidebar.classList.toggle('is-collapsed');
  document.querySelector('[data-toggle-sidebar]').setAttribute('aria-expanded', String(!collapsed));
}

function setDefaults() {
  const first = new Date(today.getFullYear(), today.getMonth(), 1);
  const last = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  elements.dateFrom.value = localDate(first);
  elements.dateTo.value = localDate(last);
  renderHallFilter();
}

document.querySelectorAll('[data-icon]').forEach(element => {
  element.innerHTML = icon(element.dataset.icon);
});
setDefaults();
document.querySelector('.page-footer span').textContent = `© ${today.getFullYear()} SHEMS · Social Hall Event Management System`;
Promise.all([api.get('/halls'),api.get('/reservations'),api.get('/payments'),api.get('/customers')]).then(([hallRecords,reservationRecords,paymentRecords,customerRecords])=>{
  halls=hallRecords.map(hall=>({...hall,state:hall.operationalStatus.toLowerCase(),prepMinutes:hall.preparationMinutes,image:hall.name.slice(0,2).toUpperCase()}));
  reservations=reservationRecords;payments=paymentRecords;customers=customerRecords;
  events=reservations.filter(item=>item.status==='Confirmed').map(item=>({
    id:item.id,date:item.eventDate,name:item.eventName,type:item.eventType,hallId:item.hallId,
    customer:item.customerName,start:item.startTime,end:item.endTime,status:item.status
  }));
  pendingRequests=reservations.filter(item=>item.status==='Pending').map(item=>({
    id:item.id,name:item.eventName,customer:item.customerName,hallId:item.hallId,
    date:item.eventDate,start:item.startTime,end:item.endTime
  }));
  renderHallFilter();renderActivity();renderDashboard();
}).catch(error=>{
  elements.stats.innerHTML=`<article class="stat-card"><strong>API unavailable</strong><span>${escapeHtml(error.message)}</span></article>`;
  elements.hallBody.innerHTML=`<tr><td class="empty-row" colspan="5">${escapeHtml(error.message)}</td></tr>`;
  elements.eventBody.innerHTML='<tr><td class="empty-row" colspan="6">Could not load upcoming events.</td></tr>';
  elements.approvals.innerHTML='<div class="empty-state">Could not load reservation requests.</div>';
  elements.activity.innerHTML='<div class="empty-state">Could not load activity.</div>';
  elements.chart.innerHTML='';
  elements.revenueTotal.textContent='Unavailable';
});

document.querySelector('[data-toggle-sidebar]').addEventListener('click', toggleSidebar);
elements.scrim.addEventListener('click', () => {
  elements.sidebar.classList.remove('mobile-open');
  elements.scrim.hidden = true;
});
document.querySelectorAll('[data-page]').forEach(button => button.addEventListener('click', () => setPage(button.dataset.page)));
elements.hallFilter.addEventListener('change', renderDashboard);
elements.dateFrom.addEventListener('change', () => {
  if (elements.dateTo.value && elements.dateFrom.value > elements.dateTo.value) elements.dateTo.value = elements.dateFrom.value;
  renderDashboard();
});
elements.dateTo.addEventListener('change', () => {
  if (elements.dateFrom.value && elements.dateTo.value < elements.dateFrom.value) elements.dateFrom.value = elements.dateTo.value;
  renderDashboard();
});
document.querySelector('#reset-filters').addEventListener('click', () => {
  elements.hallFilter.value = 'all';
  setDefaults();
  renderDashboard();
});
document.querySelector('#revenue-period').addEventListener('change', renderChart);
elements.search.addEventListener('input', () => renderSearchResults(elements.search.value));
elements.search.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    elements.searchResults.hidden = true;
    elements.search.blur();
  }
});
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    elements.search.focus();
  }
  if (event.key === 'Escape') {
    closeMenus();
    if (window.matchMedia('(max-width: 650px)').matches) {
      elements.sidebar.classList.remove('mobile-open');
      elements.scrim.hidden = true;
      document.querySelector('[data-toggle-sidebar]').setAttribute('aria-expanded', 'false');
    }
  }
});

document.addEventListener('click', event => {
  const trigger = event.target.closest('[data-menu-trigger]');
  if (trigger) {
    const name = trigger.dataset.menuTrigger;
    const menu = document.querySelector(`[data-menu="${name}"]`);
    const shouldOpen = menu.hidden;
    closeMenus(name);
    menu.hidden = !shouldOpen;
    trigger.setAttribute('aria-expanded', String(shouldOpen));
    return;
  }
  const searchResult = event.target.closest('[data-search-result]');
  if (searchResult) {
    const match = elements.searchResults._matches?.[Number(searchResult.dataset.searchResult)];
    elements.searchResults.hidden = true;
    if (match) match.action();
    return;
  }
  const hallDetail = event.target.closest('[data-hall-details]');
  if (hallDetail) return showHallDetails(hallDetail.dataset.hallDetails);
  const requestDetail = event.target.closest('[data-request-details]');
  if (requestDetail) return showRequestDetails(requestDetail.dataset.requestDetails);
  const approve = event.target.closest('[data-approve-request], [data-dialog-approve]');
  if (approve) return resolveRequest(approve.dataset.approveRequest || approve.dataset.dialogApprove, true);
  const reject = event.target.closest('[data-reject-request], [data-dialog-reject]');
  if (reject) return resolveRequest(reject.dataset.rejectRequest || reject.dataset.dialogReject, false);
  if (event.target.closest('[data-close-dialog]')) return closeDialog();
  const action = event.target.closest('[data-quick-action]');
  if (action) return handleQuickAction(action.dataset.quickAction);
  const prototype = event.target.closest('[data-prototype]');
  if (prototype) {
    closeMenus();
    return showToast(`${prototype.dataset.prototype} is a non-functional prototype action.`);
  }
  if (!event.target.closest('.menu-anchor')) closeMenus();
});

elements.dialog.addEventListener('click', event => {
  if (event.target === elements.dialog) closeDialog();
});
elements.dialog.addEventListener('submit', event => {
  if (!event.target.matches('[data-action-form]')) return;
  event.preventDefault();
  const form = event.target;
  if (!form.reportValidity()) return;
  if (form.dataset.actionForm === 'New Reservation') {
    const start = form.elements['event-start'].value;
    const end = form.elements['event-end'].value;
    if (end <= start) {
      form.elements['event-end'].setCustomValidity('End time must be after start time.');
      form.elements['event-end'].reportValidity();
      form.elements['event-end'].addEventListener('input', () => form.elements['event-end'].setCustomValidity(''), { once: true });
      return;
    }
  }
  const action = form.dataset.actionForm;
  if (action === 'Add New Hall') {
    const hallName = form.elements['hall-name'].value.trim();
    if (halls.some(hall => hall.name.toLowerCase() === hallName.toLowerCase())) {
      form.elements['hall-name'].setCustomValidity('A hall with this name is already in the sample list.');
      form.elements['hall-name'].reportValidity();
      form.elements['hall-name'].addEventListener('input', () => form.elements['hall-name'].setCustomValidity(''), { once: true });
      return;
    }
    const newHall = {
      id: `demo-${Date.now()}`,
      name: hallName,
      capacity: Number(form.elements['hall-capacity'].value),
      prepMinutes: Number(form.elements['hall-preparation'].value),
      state: 'active',
      image: 'NH'
    };
    halls.push(newHall);
    renderHallFilter();
    elements.hallFilter.value = newHall.id;
    renderDashboard();
  }
  closeDialog();
  showToast(action === 'Add New Hall' ? 'Hall added to this local demo session.' : `${action} prototype submitted. No backend action was performed.`);
});

window.addEventListener('resize', () => {
  if (!window.matchMedia('(max-width: 650px)').matches) {
    elements.sidebar.classList.remove('mobile-open');
    elements.scrim.hidden = true;
  }
});
