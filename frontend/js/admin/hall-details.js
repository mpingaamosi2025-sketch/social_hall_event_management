import { loadHalls, updateHallStatus } from './hall-data.js';
import { navigateToPage } from './page-navigation.js';

const iconPaths = {
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1"/>',
  building: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 21v-4h6v4M8 7h1m6 0h1M8 11h1m6 0h1"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  sparkles: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/>',
  users: '<circle cx="10" cy="7" r="4"/><path d="M3 21v-2a7 7 0 0 1 14 0v2"/>',
  wallet: '<rect x="3" y="5" width="18" height="15" rx="2"/>',
  chart: '<path d="M3 3v18h18M8 15l4-4 3 3 6-7"/>',
  'user-group': '<circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1"/>',
  settings: '<circle cx="12" cy="12" r="3"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>'
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || iconPaths.building}</svg>`;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function money(value) {
  if (value == null) return 'Not configured';
  return `TZS ${new Intl.NumberFormat('en-TZ', { maximumFractionDigits: 2 }).format(value)}`;
}

function dateLabel(value) {
  if (!value) return 'Not recorded';
  return new Intl.DateTimeFormat('en-TZ', { month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(`${value}T12:00:00`));
}

const params = new URLSearchParams(window.location.search);
const hallId = params.get('id');
const content = document.querySelector('#details-content');
let halls = [];
let hall = null;

function showToast(message, error = false) {
  const toast = document.createElement('div');
  toast.className = `toast${error ? ' error' : ''}`;
  toast.textContent = message;
  document.querySelector('#toast-region').append(toast);
  window.setTimeout(() => toast.remove(), 3500);
}

function renderNotFound() {
  content.innerHTML = `<section class="details-card details-empty"><div class="eyebrow">INVALID HALL REFERENCE</div><h2>Hall not found</h2><p>The hall ID is missing or does not exist in the API.</p><a href="./halls.html">Back to Social Halls</a></section>`;
}

function openStatusDialog() {
  const statuses = ['Active', 'Maintenance', 'Inactive'];
  document.querySelector('#details-dialog-content').innerHTML = `<div class="dialog-heading"><div class="eyebrow">CHANGE OPERATING STATUS</div><h2>${escapeHtml(hall.name)}</h2><p>Changing operational status does not cancel existing reservations.</p></div><div class="status-dialog-options">${statuses.map(status => `<button type="button" data-selected-status="${status}" class="${status === hall.operationalStatus ? 'active' : ''}">${status}</button>`).join('')}</div><div class="dialog-actions"><button type="button" data-close-details-dialog>Cancel</button><button class="confirm-button" type="button" data-confirm-status disabled>Change status</button></div>`;
  document.querySelector('#details-dialog').showModal();
}

function render() {
  const image = hall.image
    ? `<img src="${escapeHtml(hall.image)}" alt="${escapeHtml(hall.name)}" data-hall-image>`
    : `<span class="details-image-fallback" role="img" aria-label="${escapeHtml(hall.name)} photograph unavailable">${icon('building')}</span>`;
  const facilities = Array.isArray(hall.facilities) && hall.facilities.length
    ? hall.facilities.map(facility => `<span class="facility-badge">${escapeHtml(facility)}</span>`).join('')
    : '<span class="facility-badge">No facilities listed</span>';

  content.innerHTML = `
    <div class="details-heading">
      <div><a class="back-link" href="./halls.html">← Back to Social Halls</a><div class="eyebrow">VENUE ADMINISTRATION</div><h2>${escapeHtml(hall.name)}</h2><p>${escapeHtml(hall.location)}</p></div>
      <div class="details-heading-actions"><button type="button" id="status-button">Change Operational Status</button><button type="button" id="schedule-button">View Reservation Schedule</button><a class="primary" href="./edit-hall.html?id=${encodeURIComponent(hall.id)}">Edit Hall</a></div>
    </div>
    <div class="details-layout">
      <section class="details-card details-image-card">${image}</section>
      <section class="details-card">
        <div class="details-record">
          <div class="details-status-row"><span class="operational-status ${String(hall.operationalStatus).toLowerCase()}">${escapeHtml(hall.operationalStatus)}</span><span class="details-id">Hall ID: ${escapeHtml(hall.id)}</span></div>
        </div>
        <section class="details-section"><h3>Description</h3><p class="details-description">${escapeHtml(hall.description || 'No description is configured for this hall.')}</p></section>
        <section class="details-section"><h3>Hall Information</h3><div class="details-grid">
          <div class="details-item"><span>Location</span><strong>${escapeHtml(hall.location)}</strong></div>
          <div class="details-item"><span>Maximum Capacity</span><strong>${Number(hall.capacity).toLocaleString()} guests</strong></div>
          <div class="details-item"><span>Standard Rental Price</span><strong>${escapeHtml(money(hall.standardRentalPrice))}</strong></div>
          <div class="details-item"><span>Preparation Duration</span><strong>${Number(hall.preparationMinutes)} minutes</strong></div>
          <div class="details-item"><span>Date Added</span><strong>${escapeHtml(dateLabel(hall.dateAdded))}</strong></div>
          <div class="details-item"><span>Operational Status</span><strong>${escapeHtml(hall.operationalStatus)}</strong></div>
        </div></section>
        <section class="details-section"><h3>Facilities</h3><div class="details-facilities">${facilities}</div></section>
      </section>
    </div>`;
  document.querySelector('#status-button').addEventListener('click', openStatusDialog);
  document.querySelector('#schedule-button').addEventListener('click', () => {
    window.location.href = `./reservations.html?hall=${encodeURIComponent(hall.id)}`;
  });
}

loadHalls().then(records => {
  halls = records;
  hall = halls.find(item => item.id === hallId);
  if (!hall) renderNotFound();
  else render();
}).catch(error => {
  content.innerHTML = `<section class="details-card details-empty"><div class="eyebrow">DATA UNAVAILABLE</div><h2>Could not load hall data</h2><p>${escapeHtml(error instanceof Error ? error.message : 'Browser storage could not be read.')}</p><a href="./halls.html">Back to Social Halls</a></section>`;
});

document.querySelectorAll('[data-icon]').forEach(element => { element.innerHTML = icon(element.dataset.icon); });

document.querySelector('[data-toggle-sidebar]').addEventListener('click', () => {
  if (window.matchMedia('(max-width: 650px)').matches) {
    const open = document.querySelector('#sidebar').classList.toggle('mobile-open');
    document.querySelector('[data-close-drawer]').hidden = !open;
  } else {
    document.querySelector('#sidebar').classList.toggle('is-collapsed');
  }
});
document.querySelector('[data-close-drawer]').addEventListener('click', () => {
  document.querySelector('#sidebar').classList.remove('mobile-open');
  document.querySelector('[data-close-drawer]').hidden = true;
});
document.querySelectorAll('[data-nav-page]').forEach(button => button.addEventListener('click', () => {
  navigateToPage(button.dataset.navPage);
}));

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (document.querySelector('#details-dialog').open) document.querySelector('#details-dialog').close();
  document.querySelector('#sidebar').classList.remove('mobile-open');
  document.querySelector('[data-close-drawer]').hidden = true;
});

document.addEventListener('click', event => {
  const status = event.target.closest('[data-selected-status]');
  if (status) {
    document.querySelectorAll('[data-selected-status]').forEach(button => button.classList.remove('active'));
    status.classList.add('active');
    const confirm = document.querySelector('[data-confirm-status]');
    confirm.disabled = false;
    confirm.dataset.nextStatus = status.dataset.selectedStatus;
  }
  const confirm = event.target.closest('[data-confirm-status]');
  if (confirm) {
    const nextStatus = confirm.dataset.nextStatus;
    if (!nextStatus || !hall) return;
    updateHallStatus(hall.id, nextStatus).then(updated => {
      hall = updated;
      render();
      document.querySelector('#details-dialog').close();
      showToast(`${hall.name} changed to ${nextStatus}. Existing reservations were not cancelled.`);
    }).catch(error => showToast(`Could not update hall status: ${error.message}`, true));
  }
  if (event.target.closest('[data-close-details-dialog]')) document.querySelector('#details-dialog').close();
});
