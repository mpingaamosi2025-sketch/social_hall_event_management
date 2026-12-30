import { loadReservations } from './reservation-data.js';
import { loadHalls } from './hall-data.js';
import { api } from './api.js';

const modules = {
  events: { title: 'Events Management', heading: 'Events calendar', description: 'Track events created from hall reservations and review their current booking status.', icon: 'sparkles' },
  customers: { title: 'Customers', heading: 'Customer directory', description: 'Manage customer profiles created directly or linked to reservations.', icon: 'users' },
  payments: { title: 'Payments & Transactions', heading: 'Payments & transactions', description: 'Review the persisted payment ledger and record a ledger entry for a reservation.', icon: 'wallet' },
  reports: { title: 'Reports & Analytics', heading: 'Reports & analytics', description: 'Summarize reservation, hall, customer, and payment activity from the API.', icon: 'chart' },
  staff: { title: 'Staff & Users', heading: 'Staff & users', description: 'Manage staff directory profiles stored by the SHEMS API.', icon: 'user-group' },
  settings: { title: 'Settings', heading: 'Workspace settings', description: 'Save organization and reservation defaults through the SHEMS API.', icon: 'settings' }
};
const defaults = {
  settings: { organization: 'SHEMS Social Halls', contactEmail: 'admin@example.com', phone: '+255 700 000 000', timezone: 'Africa/Dar_es_Salaam', defaultPreparation: 60, emailNotifications: true, reservationAlerts: true }
};
const icons = {
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  building: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 21v-4h6v4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  sparkles: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87"/>',
  wallet: '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18m-5 5h2"/>',
  chart: '<path d="M3 3v18h18M8 15l4-4 3 3 6-7"/>',
  'user-group': '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2"/><path d="M3 20v-1a6 6 0 0 1 12 0v1Zm13-5a4 4 0 0 1 5 4v1h-3"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z" transform="translate(-1 -1)"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>'
};
const numberFormat = new Intl.NumberFormat('en-TZ', { maximumFractionDigits: 0 });
const today = new Date();
const dateToday = localDate(today);
const params = new URLSearchParams(location.search);
const moduleKey = params.get('module') || 'events';
const current = modules[moduleKey] ? moduleKey : 'events';
let reservations = [];
let halls = [];
let loadError = '';
let customers = [];
let payments = [];
let staff = [];
let settings = { ...defaults.settings };
let reportSummary = null;
let search = '';
let statusFilter = 'all';
let dialogMode = '';
let dialogRecordId = '';

const content = document.querySelector('#module-content');
const dialog = document.querySelector('#module-dialog');
const dialogContent = document.querySelector('#module-dialog-content');
const toastRegion = document.querySelector('#toast-region');

function icon(name) {
  const drawing = icons[name] || icons.settings;
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${drawing}</svg>`;
}
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}
function localDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function money(value) {
  return numberFormat.format(Number(value) || 0);
}
function dateLabel(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-TZ', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(`${value}T12:00:00`));
}
function reservationHall(id) {
  return halls.find(hall => hall.id === id)?.name || 'Unknown hall';
}
function showToast(message, error = false) {
  const toast = document.createElement('div');
  toast.className = `toast${error ? ' error' : ''}`;
  toast.textContent = message;
  toastRegion.append(toast);
  window.setTimeout(() => toast.remove(), 3500);
}
function openDialog(title, description, body, mode, recordId = '') {
  dialogMode = mode;
  dialogRecordId = recordId;
  dialogContent.innerHTML = `<div class="module-dialog-copy"><div class="eyebrow">SHEMS API</div><h2 id="module-dialog-title">${escapeHtml(title)}</h2><p>${escapeHtml(description)}</p>${body}</div>`;
  dialog.showModal();
}
function closeDialog() {
  if (dialog.open) dialog.close();
}
function formField(label, name, value = '', type = 'text', required = true, placeholder = '') {
  return `<label>${escapeHtml(label)}${type === 'textarea'
    ? `<textarea name="${name}" ${required ? 'required' : ''} placeholder="${escapeHtml(placeholder)}">${escapeHtml(value)}</textarea>`
    : `<input name="${name}" type="${type}" value="${escapeHtml(value)}" ${required ? 'required' : ''} placeholder="${escapeHtml(placeholder)}">`}</label>`;
}
function moduleHeader() {
  const item = modules[current];
  return `<header class="module-heading"><div><div class="eyebrow">${escapeHtml(item.title.toUpperCase())}</div><h2>${escapeHtml(item.heading)}</h2><p>${escapeHtml(item.description)}</p></div><div class="module-heading-actions">${headerActions()}</div></header>`;
}
function headerActions() {
  if (current === 'events') return '<button class="module-button primary" type="button" data-action="new-reservation">New Reservation</button>';
  if (current === 'customers') return '<button class="module-button primary" type="button" data-action="add-customer">Add Customer</button>';
  if (current === 'payments') return '<button class="module-button primary" type="button" data-action="add-payment">Record Payment</button>';
  if (current === 'reports') return '<button class="module-button primary" type="button" data-action="export-report">Export CSV</button>';
  if (current === 'staff') return '<button class="module-button primary" type="button" data-action="add-staff">Add Staff Member</button>';
  return '';
}
function kpiCards(items) {
  return `<section class="module-kpis">${items.map(([label, value]) => `<article class="module-kpi"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></article>`).join('')}</section>`;
}
function tableCard(title, subtitle, headers, rows, emptyText) {
  return `<section class="module-card"><div class="module-card-heading"><div><h3>${escapeHtml(title)}</h3><p>${escapeHtml(subtitle)}</p></div></div><div class="module-table-wrap"><table class="module-table"><thead><tr>${headers.map(header => `<th>${escapeHtml(header)}</th>`).join('')}</tr></thead><tbody>${rows || `<tr><td class="module-empty" colspan="${headers.length}">${escapeHtml(emptyText)}</td></tr>`}</tbody></table></div></section>`;
}
function tableActions(items) {
  return `<div class="module-row-actions">${items.join('')}</div>`;
}
function statusPill(status, tone = '') {
  return `<span class="module-pill ${tone}">${escapeHtml(status)}</span>`;
}
function makeSearchToolbar(placeholder, filters = '') {
  return `<section class="module-card module-toolbar"><label>Search<input type="search" data-module-search placeholder="${escapeHtml(placeholder)}" value="${escapeHtml(search)}"></label>${filters}</section>`;
}
async function loadModuleData() {
  try {
    [halls, reservations, customers, payments, staff, settings, reportSummary] = await Promise.all([
      loadHalls(), loadReservations(), api.get('/customers'), api.get('/payments'),
      api.get('/staff'), api.get('/settings'), api.get('/reports/summary')
    ]);
  } catch (error) {
    loadError = error.message;
    console.error('Could not load module data from SHEMS API:', error);
  }
}
function renderError() {
  content.innerHTML = `${moduleHeader()}<section class="module-card"><div class="module-empty"><strong>API data could not be loaded.</strong><p>${escapeHtml(loadError)}</p><p>Check the backend connection and administrator credentials, then reload this page.</p></div></section>`;
}

function renderEvents() {
  const rows = reservations.filter(item => {
    const text = `${item.id} ${item.eventName} ${item.customerName} ${reservationHall(item.hallId)}`.toLowerCase();
    return (!search || text.includes(search.toLowerCase())) && (statusFilter === 'all' || item.status === statusFilter);
  }).sort((a, b) => a.eventDate.localeCompare(b.eventDate) || a.startTime.localeCompare(b.startTime)).map(item =>
    `<tr><td><strong>${escapeHtml(item.eventName)}</strong><small>${escapeHtml(item.eventType)} · ${escapeHtml(item.id)}</small></td><td>${escapeHtml(item.customerName)}</td><td>${escapeHtml(reservationHall(item.hallId))}</td><td>${escapeHtml(dateLabel(item.eventDate))}<small>${escapeHtml(item.startTime)}–${escapeHtml(item.endTime)}</small></td><td>${statusPill(item.status, item.status === 'Confirmed' ? 'success' : item.status === 'Pending' ? 'warning' : 'muted')}</td><td>${tableActions([`<button type="button" data-view-reservation="${escapeHtml(item.id)}">View booking</button>`])}</td></tr>`
  ).join('');
  const upcoming = reservations.filter(item => item.eventDate >= dateToday && item.status === 'Confirmed').length;
  const pending = reservations.filter(item => item.status === 'Pending').length;
  content.innerHTML = `${moduleHeader()}${kpiCards([['Events on record', money(reservations.length)], ['Upcoming confirmed', money(upcoming)], ['Awaiting approval', money(pending)], ['Halls represented', money(new Set(reservations.map(item => item.hallId)).size)]])}${makeSearchToolbar('Search events, customers or halls...', `<label>Status<select data-status-filter><option value="all">All statuses</option>${['Pending', 'Confirmed', 'Rejected', 'Cancelled'].map(value => `<option ${statusFilter === value ? 'selected' : ''}>${value}</option>`).join('')}</select></label>`)}${tableCard('Scheduled events', 'Events are linked to their source reservation so booking changes stay consistent.', ['EVENT', 'CUSTOMER', 'SOCIAL HALL', 'DATE & TIME', 'BOOKING STATUS', 'ACTIONS'], rows, 'No events match the current search and filter.') }<p class="module-footer">Events and approval changes are backed by the SHEMS API.</p>`;
}

function allCustomers() {
  const records = new Map();
  for (const customer of customers) {
    const key = String(customer.id);
    records.set(key, { ...customer, reservations: 0, source: 'Customer profile' });
  }
  for (const reservation of reservations) {
    const existing = [...records.values()].find(customer => customer.phone === reservation.customerPhone);
    if (existing) existing.reservations += 1;
  }
  return [...records.values()];
}
function renderCustomers() {
  const list = allCustomers().filter(item => `${item.name} ${item.email} ${item.phone}`.toLowerCase().includes(search.toLowerCase()));
  const rows = list.map(item => `<tr><td><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.source)}</small></td><td>${escapeHtml(item.email || '—')}</td><td>${escapeHtml(item.phone || '—')}</td><td>${money(item.reservations)}</td><td>${tableActions([`<button type="button" data-edit-customer="${escapeHtml(item.id)}">Edit</button>`, `<button class="danger" type="button" data-delete-customer="${escapeHtml(item.id)}">Delete</button>`])}</td></tr>`).join('');
  content.innerHTML = `${moduleHeader()}${kpiCards([['Customer profiles', money(list.length)], ['Customer records', money(customers.length)], ['Reservation-linked', money(reservations.length)], ['With email address', money(list.filter(item => item.email).length)]])}${makeSearchToolbar('Search name, email or phone...')}${tableCard('Customer directory', 'Reservation contacts are linked to persisted customer profiles.', ['CUSTOMER', 'EMAIL', 'PHONE', 'RESERVATIONS', 'ACTIONS'], rows, 'No customers match your search.') }<p class="module-footer">Customer profiles are stored in the SHEMS database.</p>`;
}
function customerDialog(customer = {}) {
  const editing = Boolean(customer.id);
  const form = `<form class="module-form" data-form="customer">${formField('Full name', 'name', customer.name || '')}${formField('Phone number', 'phone', customer.phone || '', 'tel')}${formField('Email address', 'email', customer.email || '', 'email', false)}${formField('Notes', 'notes', customer.notes || '', 'textarea', false, 'Optional customer notes')}<div class="form-actions"><button type="button" data-close-dialog>Cancel</button><button class="primary" type="submit">${editing ? 'Save changes' : 'Add customer'}</button></div></form>`;
  openDialog(editing ? 'Edit customer' : 'Add customer', 'Contact details are saved to the SHEMS database.', form, editing ? 'edit-customer' : 'add-customer', customer.id || '');
}

function paymentTotal() {
  return payments.reduce((total, item) => total + Number(item.amount), 0);
}
function renderPayments() {
  const list = payments.filter(item => `${item.id} ${item.reservationId} ${item.customerName} ${item.method}`.toLowerCase().includes(search.toLowerCase()));
  const rows = list.slice().sort((a, b) => String(b.date).localeCompare(String(a.date))).map(item => `<tr><td><strong>${escapeHtml(item.id)}</strong><small>${escapeHtml(item.method)}</small></td><td>${escapeHtml(item.customerName)}</td><td>${escapeHtml(item.reservationId)}</td><td>${escapeHtml(dateLabel(item.date))}</td><td><strong>TZS ${money(item.amount)}</strong></td><td>${statusPill(item.status || 'Recorded', 'success')}</td></tr>`).join('');
  content.innerHTML = `${moduleHeader()}${kpiCards([['Ledger entries', money(payments.length)], ['Total recorded', `TZS ${money(paymentTotal())}`], ['Pending reservations', money(reservations.filter(item => item.status === 'Pending').length)], ['Payment gateway', 'Not connected']])}${makeSearchToolbar('Search transaction, customer or booking...')}${tableCard('Transaction ledger', 'Entries are persisted in the database; no payment is processed.', ['TRANSACTION', 'CUSTOMER', 'RESERVATION', 'DATE', 'AMOUNT', 'STATUS'], rows, 'No payments have been recorded yet.') }<p class="module-footer">Recording a ledger entry does not charge a customer or confirm settlement.</p>`;
}
function paymentDialog() {
  const available = reservations.filter(item => item.status !== 'Rejected' && item.status !== 'Cancelled');
  const options = available.map(item => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.id)} · ${escapeHtml(item.eventName)} · ${escapeHtml(item.customerName)}</option>`).join('');
  const body = `<form class="module-form" data-form="payment"><label class="full">Reservation<select name="reservationId" required><option value="">Select a reservation</option>${options}</select></label>${formField('Amount (TZS)', 'amount', '', 'number', true, 'e.g. 250000')}<label>Payment method<select name="method" required><option value="">Select method</option><option>Bank transfer</option><option>Mobile money</option><option>Cash</option><option>Card</option></select></label><div class="form-actions"><button type="button" data-close-dialog>Cancel</button><button class="primary" type="submit">Record payment</button></div></form>`;
  openDialog('Record payment ledger entry', 'This records a ledger entry only; it does not initiate a real payment.', body, 'add-payment');
}

function renderReports() {
  const period = document.querySelector('[data-report-period]')?.value || 'all';
  const filtered = reservations.filter(item => {
    if (period === 'all') return true;
    const date = new Date(`${item.eventDate}T12:00:00`);
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    if (period === 'month') return date >= start && date < new Date(today.getFullYear(), today.getMonth() + 1, 1);
    if (period === 'quarter') return date >= new Date(today.getFullYear(), today.getMonth() - 2, 1) && date <= today;
    return date.getFullYear() === today.getFullYear();
  });
  const counts = ['Pending', 'Confirmed', 'Rejected', 'Cancelled'].map(status => [status, filtered.filter(item => item.status === status).length]);
  const max = Math.max(1, ...counts.map(([, count]) => count));
  const bars = counts.map(([status, count]) => `<div class="module-report-bar"><span>${status}</span><div class="module-report-track"><i style="width:${Math.max(0, count / max * 100)}%"></i></div><strong>${money(count)}</strong></div>`).join('');
  const selectedPayments = payments.filter(payment => period === 'all' || filtered.some(item => item.id === payment.reservationId));
  const activeHallCount = reportSummary?.activeHallCount ?? halls.filter(item => item.operationalStatus === 'Active').length;
  const totalHallCount = reportSummary?.hallCount ?? halls.length;
  content.innerHTML = `${moduleHeader()}<section class="module-card module-toolbar"><label>Report period<select data-report-period><option value="all" ${period === 'all' ? 'selected' : ''}>All records</option><option value="month" ${period === 'month' ? 'selected' : ''}>This month</option><option value="quarter" ${period === 'quarter' ? 'selected' : ''}>Last 3 months</option><option value="year" ${period === 'year' ? 'selected' : ''}>This year</option></select></label><span class="module-note">Filters are based on reservation event dates.</span></section>${kpiCards([['Reservations', money(period === 'all' ? reportSummary?.reservationCount ?? filtered.length : filtered.length)], ['Confirmed', money(period === 'all' ? reportSummary?.reservationsByStatus?.Confirmed ?? filtered.filter(item => item.status === 'Confirmed').length : filtered.filter(item => item.status === 'Confirmed').length)], ['Customers', money(period === 'all' ? reportSummary?.customerCount ?? allCustomers().length : allCustomers().length)], ['Recorded payments', `TZS ${money(period === 'all' ? reportSummary?.paymentTotal ?? paymentTotal() : selectedPayments.reduce((sum, item) => sum + Number(item.amount), 0))}`]])}<div class="module-report-grid"><section class="module-card"><div class="module-card-heading"><div><h3>Reservation status</h3><p>Bookings in the selected period</p></div></div>${bars}</section><section class="module-card"><div class="module-card-heading"><div><h3>Venue and payment overview</h3><p>Current API records</p></div></div><div class="module-report-bar"><span>Active halls</span><div class="module-report-track"><i style="width:${Math.min(100, activeHallCount / Math.max(1, totalHallCount) * 100)}%"></i></div><strong>${money(activeHallCount)} / ${money(totalHallCount)}</strong></div><div class="module-report-bar"><span>Payments</span><div class="module-report-track"><i style="width:${Math.min(100, selectedPayments.length * 12)}%"></i></div><strong>TZS ${money(selectedPayments.reduce((sum, item) => sum + Number(item.amount), 0))}</strong></div><p class="module-note">Financial totals reflect ledger records and are not audited statements.</p></section></div><p class="module-footer">Export CSV downloads a summary of API reservations in the selected period.</p>`;
}
function exportReport() {
  const period = document.querySelector('[data-report-period]')?.value || 'all';
  const rows = [['Reservation ID', 'Event', 'Customer', 'Hall', 'Date', 'Status']];
  const data = reservations.filter(item => {
    if (period === 'all') return true;
    const date = new Date(`${item.eventDate}T12:00:00`);
    if (period === 'month') return date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth();
    if (period === 'quarter') return date >= new Date(today.getFullYear(), today.getMonth() - 2, 1) && date <= today;
    return date.getFullYear() === today.getFullYear();
  });
  for (const item of data) rows.push([item.id, item.eventName, item.customerName, reservationHall(item.hallId), item.eventDate, item.status]);
  const csv = rows.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `shems-report-${dateToday}.csv`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Report CSV downloaded.');
}

function renderStaff() {
  const list = staff.filter(item => `${item.name} ${item.email} ${item.role} ${item.status}`.toLowerCase().includes(search.toLowerCase()));
  const rows = list.map(item => `<tr><td><strong>${escapeHtml(item.name)}</strong></td><td>${escapeHtml(item.email)}</td><td>${escapeHtml(item.role)}</td><td>${statusPill(item.status, item.status === 'Active' ? 'success' : item.status === 'Invited' ? 'warning' : 'muted')}</td><td>${tableActions([`<button type="button" data-edit-staff="${escapeHtml(item.id)}">Edit</button>`, `<button type="button" data-toggle-staff="${escapeHtml(item.id)}">${item.status === 'Active' ? 'Deactivate' : 'Activate'}</button>`])}</td></tr>`).join('');
  content.innerHTML = `${moduleHeader()}${kpiCards([['Staff profiles', money(staff.length)], ['Active', money(staff.filter(item => item.status === 'Active').length)], ['Invited', money(staff.filter(item => item.status === 'Invited').length)], ['Authentication', 'Admin API only']])}${makeSearchToolbar('Search staff name, email or role...')}${tableCard('Staff directory', 'Profiles and status are persisted by the API; they do not have individual sign-in accounts.', ['STAFF MEMBER', 'EMAIL', 'ROLE', 'STATUS', 'ACTIONS'], rows, 'No staff profiles match your search.') }<p class="module-footer">Staff profiles do not create authenticated user accounts.</p>`;
}
function staffDialog(item = {}) {
  const editing = Boolean(item.id);
  const roleOptions = ['Administrator', 'Venue Manager', 'Reservations Officer', 'Finance Officer'];
  const body = `<form class="module-form" data-form="staff">${formField('Full name', 'name', item.name || '')}${formField('Email address', 'email', item.email || '', 'email')}<label>Role<select name="role" required>${roleOptions.map(role => `<option ${item.role === role ? 'selected' : ''}>${role}</option>`).join('')}</select></label><label>Status<select name="status" required>${['Active', 'Invited', 'Inactive'].map(status => `<option ${item.status === status ? 'selected' : ''}>${status}</option>`).join('')}</select></label><div class="form-actions"><button type="button" data-close-dialog>Cancel</button><button class="primary" type="submit">${editing ? 'Save changes' : 'Add profile'}</button></div></form>`;
  openDialog(editing ? 'Edit staff profile' : 'Add staff profile', 'This profile is saved through the API and does not create an authenticated account.', body, editing ? 'edit-staff' : 'add-staff', item.id || '');
}

function renderSettings() {
  content.innerHTML = `${moduleHeader()}<form class="module-settings-grid" data-form="settings"><section class="module-card"><div class="module-card-heading"><div><h3>Organization profile</h3><p>Organization and contact details used by SHEMS.</p></div></div><div class="module-form">${formField('Organization name', 'organization', settings.organization)}${formField('Contact email', 'contactEmail', settings.contactEmail, 'email', false)}${formField('Contact phone', 'phone', settings.phone, 'tel', false)}<label>Time zone<select name="timezone"><option value="Africa/Dar_es_Salaam" ${settings.timezone === 'Africa/Dar_es_Salaam' ? 'selected' : ''}>East Africa Time (Dar es Salaam)</option><option value="UTC" ${settings.timezone === 'UTC' ? 'selected' : ''}>UTC</option></select></label></div></section><section class="module-card"><div class="module-card-heading"><div><h3>Reservation defaults</h3><p>Defaults used by reservation operations.</p></div></div><div class="module-form"><label>Default preparation time (minutes)<input name="defaultPreparation" type="number" min="0" step="1" value="${escapeHtml(settings.defaultPreparation)}" required></label><label class="module-check"><input name="emailNotifications" type="checkbox" ${settings.emailNotifications ? 'checked' : ''}> Email notifications enabled</label><label class="module-check"><input name="reservationAlerts" type="checkbox" ${settings.reservationAlerts ? 'checked' : ''}> Reservation alerts enabled</label><div class="module-note full">Notification delivery is not configured.</div></div></section><div class="module-heading-actions full"><button class="module-button primary" type="submit">Save settings</button><button class="module-button" type="button" data-action="reset-settings">Restore defaults</button></div><p class="module-feedback full" id="settings-feedback" aria-live="polite"></p></form>`;
}

function render() {
  document.querySelector('#module-title').textContent = modules[current].title;
  document.querySelector('#module-breadcrumb').textContent = modules[current].title;
  document.title = `${modules[current].title} | SHEMS`;
  document.querySelectorAll('[data-module-link]').forEach(link => {
    const active = link.dataset.moduleLink === current;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (loadError) return renderError();
  if (current === 'events') renderEvents();
  else if (current === 'customers') renderCustomers();
  else if (current === 'payments') renderPayments();
  else if (current === 'reports') renderReports();
  else if (current === 'staff') renderStaff();
  else renderSettings();
}

async function submitForm(form) {
  const values = Object.fromEntries(new FormData(form).entries());
  if (form.dataset.form === 'customer') {
    try {
      const payload = { name: values.name.trim(), phone: values.phone.trim(), email: values.email.trim(), notes: values.notes.trim() };
      const saved = dialogRecordId
        ? await api.put(`/customers/${encodeURIComponent(dialogRecordId)}`, payload)
        : await api.post('/customers', payload);
      customers = dialogRecordId ? customers.map(item => item.id === saved.id ? saved : item) : [...customers, saved];
      closeDialog();render();showToast(dialogRecordId ? 'Customer updated.' : 'Customer added.');
    } catch (error) { showToast(`Could not save customer: ${error.message}`, true); }
    return;
  }
  if (form.dataset.form === 'payment') {
    const amount = Number(values.amount);
    if (!Number.isFinite(amount) || amount <= 0) return showToast('Enter a payment amount greater than zero.', true);
    const reservation = reservations.find(item => item.id === values.reservationId);
    if (!reservation) return showToast('Select an existing reservation.', true);
    try {
      payments.push(await api.post('/payments', { reservationId: reservation.id, amount, method: values.method }));
      closeDialog();render();showToast('Payment ledger entry recorded.');
    } catch (error) { showToast(`Could not record payment: ${error.message}`, true); }
    return;
  }
  if (form.dataset.form === 'staff') {
    try {
      const payload = { name: values.name.trim(), email: values.email.trim(), role: values.role, status: values.status };
      const saved = dialogRecordId
        ? await api.put(`/staff/${encodeURIComponent(dialogRecordId)}`, payload)
        : await api.post('/staff', payload);
      staff = dialogRecordId ? staff.map(item => item.id === saved.id ? saved : item) : [...staff, saved];
      closeDialog();render();showToast(dialogRecordId ? 'Staff profile updated.' : 'Staff profile added.');
    } catch (error) { showToast(`Could not save staff profile: ${error.message}`, true); }
    return;
  }
  if (form.dataset.form === 'settings') {
    const preparation = Number(values.defaultPreparation);
    if (!Number.isInteger(preparation) || preparation < 0) return showToast('Preparation time must be a non-negative whole number.', true);
    const nextSettings = {
      organization: values.organization.trim(), contactEmail: values.contactEmail.trim(), phone: values.phone.trim(), timezone: values.timezone,
      defaultPreparation: preparation, emailNotifications: form.elements.emailNotifications.checked, reservationAlerts: form.elements.reservationAlerts.checked
    };
    try {
      settings = await api.put('/settings', nextSettings);
      document.querySelector('#settings-feedback').textContent = 'Settings saved to the database.';
      showToast('Settings saved.');
    } catch (error) { showToast(`Could not save settings: ${error.message}`, true); }
  }
}
async function handleAction(action, target) {
  if (action === 'new-reservation') location.href = './add-reservation.html';
  if (action === 'add-customer') customerDialog();
  if (action === 'add-payment') paymentDialog();
  if (action === 'add-staff') staffDialog();
  if (action === 'export-report') exportReport();
  if (action === 'reset-settings') {
    try {
      settings = await api.put('/settings', { ...defaults.settings });
      render();showToast('Default settings restored.');
    } catch (error) { showToast(`Could not restore settings: ${error.message}`, true); }
  }
  if (target.dataset.editCustomer) customerDialog(customers.find(item => String(item.id) === target.dataset.editCustomer));
  if (target.dataset.deleteCustomer) {
    try {
      await api.delete(`/customers/${encodeURIComponent(target.dataset.deleteCustomer)}`);
      customers = customers.filter(item => String(item.id) !== target.dataset.deleteCustomer);
      render();showToast('Customer removed.');
    } catch (error) { showToast(`Could not remove customer: ${error.message}`, true); }
  }
  if (target.dataset.editStaff) staffDialog(staff.find(item => String(item.id) === target.dataset.editStaff));
  if (target.dataset.toggleStaff) {
    const item = staff.find(profile => String(profile.id) === target.dataset.toggleStaff);
    if (!item) return;
    const status = item.status === 'Active' ? 'Inactive' : 'Active';
    try {
      const saved = await api.patch(`/staff/${encodeURIComponent(item.id)}/status?${new URLSearchParams({ status })}`);
      staff = staff.map(profile => profile.id === saved.id ? saved : profile);
      render();showToast('Staff profile status updated.');
    } catch (error) { showToast(`Could not update staff status: ${error.message}`, true); }
  }
  if (target.dataset.viewReservation) location.href = `./reservation-details.html?id=${encodeURIComponent(target.dataset.viewReservation)}`;
}

document.querySelectorAll('[data-icon]').forEach(element => { element.innerHTML = icon(element.dataset.icon); });
render();
loadModuleData().then(() => {
  render();
  if (current === 'customers' && params.get('add') === '1' && !loadError) customerDialog();
});
document.querySelector('[data-toggle-sidebar]').addEventListener('click', () => {
  const sidebar = document.querySelector('#sidebar');
  const scrim = document.querySelector('[data-close-drawer]');
  if (matchMedia('(max-width:650px)').matches) {
    const open = sidebar.classList.toggle('mobile-open');
    scrim.hidden = !open;
    document.querySelector('[data-toggle-sidebar]').setAttribute('aria-expanded', String(open));
  } else {
    const collapsed = sidebar.classList.toggle('is-collapsed');
    document.querySelector('[data-toggle-sidebar]').setAttribute('aria-expanded', String(!collapsed));
  }
});
document.querySelector('[data-close-drawer]').addEventListener('click', () => {
  document.querySelector('#sidebar').classList.remove('mobile-open');
  document.querySelector('[data-close-drawer]').hidden = true;
});
content.addEventListener('input', event => {
  if (event.target.matches('[data-module-search]')) {
    search = event.target.value.trim();
    render();
    const input = content.querySelector('[data-module-search]');
    input?.focus();
    input?.setSelectionRange(search.length, search.length);
  }
});
content.addEventListener('change', event => {
  if (event.target.matches('[data-status-filter]')) {
    statusFilter = event.target.value;
    render();
  } else if (event.target.matches('[data-report-period]')) render();
});
content.addEventListener('click', event => {
  const action = event.target.closest('[data-action]');
  if (action) handleAction(action.dataset.action, action);
  const rowAction = event.target.closest('[data-edit-customer], [data-delete-customer], [data-edit-staff], [data-toggle-staff], [data-view-reservation]');
  if (rowAction) handleAction('', rowAction);
});
content.addEventListener('submit', async event => {
  const form = event.target.closest('[data-form="settings"]');
  if (!form) return;
  event.preventDefault();
  await submitForm(form);
});
dialog.addEventListener('submit', async event => {
  const form = event.target.closest('form[data-form]');
  if (!form) return;
  event.preventDefault();
  await submitForm(form);
});
document.addEventListener('click', event => {
  if (event.target.closest('[data-close-dialog]')) closeDialog();
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  closeDialog();
  document.querySelector('#sidebar').classList.remove('mobile-open');
  document.querySelector('[data-close-drawer]').hidden = true;
});
