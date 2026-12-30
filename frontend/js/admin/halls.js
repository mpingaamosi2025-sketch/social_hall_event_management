import { loadHalls, updateHallStatus } from './hall-data.js';
import { navigateToPage } from './page-navigation.js';

const iconPaths = {
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  building: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 21v-4h6v4M8 7h1m6 0h1M8 11h1m6 0h1"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 4h.01M12 14h.01M16 14h.01M8 18h.01"/>',
  sparkles: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  wallet: '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18m-5 5h2M6 5V3h12v2"/>',
  chart: '<path d="M3 3v18h18M8 15l4-4 3 3 6-7"/><path d="M17 7h4v4"/>',
  'user-group': '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2"/><path d="M3 20v-1a6 6 0 0 1 12 0v1Zm13-5a4 4 0 0 1 5 4v1h-3"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z"/><path d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.4-2.4 1a7 7 0 0 0-1.7-1L14.5 3h-5L9 6.1a7 7 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.5a7 7 0 0 0 0 2l-2 1.5 2 3.4 2.4-1a7 7 0 0 0 1.7 1l.5 3.1h5l.5-3.1a7 7 0 0 0 1.7-1l2.4 1 2-3.4-2-1.5c.1-.3.1-.7.1-1Z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  'building-plus': '<path d="M4 21V4a1 1 0 0 1 1-1h11v18M2 21h20M8 7h.01M12 7h.01M8 11h.01M12 11h.01M8 15h.01M12 15h.01"/><path d="M19 11v6m-3-3h6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M9 4v16"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M9 9h12"/>'
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || iconPaths.layout}</svg>`;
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

let halls = [];

const state = {
  query: new URLSearchParams(window.location.search).get('search') || '',
  status: 'all',
  location: 'all',
  capacity: 'all',
  sort: 'recent',
  view: sessionStorage.getItem('shems-halls-view') === 'table' ? 'table' : 'card',
  page: 1
};

const elements = {
  summary: document.querySelector('#halls-summary'),
  search: document.querySelector('#hall-search'),
  globalSearch: document.querySelector('#global-search'),
  globalResults: document.querySelector('#search-results'),
  status: document.querySelector('#status-filter'),
  location: document.querySelector('#location-filter'),
  capacity: document.querySelector('#capacity-filter'),
  sort: document.querySelector('#sort-filter'),
  count: document.querySelector('#matching-count'),
  description: document.querySelector('#result-description'),
  cardView: document.querySelector('#card-view'),
  tableView: document.querySelector('#table-view'),
  tableBody: document.querySelector('#hall-table-body'),
  pagination: document.querySelector('#pagination'),
  dialog: document.querySelector('#halls-dialog'),
  dialogContent: document.querySelector('#halls-dialog-content')
};

function statusClass(status) {
  return status.toLowerCase();
}

function renderSummary() {
  const counts = {
    total: halls.length,
    active: halls.filter(hall => hall.operationalStatus === 'Active').length,
    maintenance: halls.filter(hall => hall.operationalStatus === 'Maintenance').length,
    inactive: halls.filter(hall => hall.operationalStatus === 'Inactive').length
  };
  const cards = [
    ['Total Halls', counts.total, 'building', 'blue'],
    ['Active Halls', counts.active, 'check', 'green'],
    ['Under Maintenance', counts.maintenance, 'clock', 'amber'],
    ['Inactive Halls', counts.inactive, 'close', 'slate']
  ];
  elements.summary.innerHTML = cards.map(([label, count, iconName, tone]) => `<article class="hall-summary-card"><span class="summary-icon ${tone}">${icon(iconName)}</span><span class="summary-copy"><span>${label}</span><strong>${count}</strong></span></article>`).join('');
}

function populateLocations() {
  const locations = [...new Set(halls.map(hall => hall.location))].sort((a, b) => a.localeCompare(b));
  elements.location.innerHTML = '<option value="all">All locations</option>' + locations.map(location => `<option value="${escapeHtml(location)}">${escapeHtml(location)}</option>`).join('');
  elements.location.value = state.location;
}

function capacityMatches(hall) {
  if (state.capacity === 'all') return true;
  if (state.capacity === '100') return hall.capacity <= 100;
  if (state.capacity === '300') return hall.capacity >= 101 && hall.capacity <= 300;
  if (state.capacity === '500') return hall.capacity >= 301 && hall.capacity <= 500;
  return hall.capacity > 500;
}

function getFilteredHalls() {
  const query = state.query.trim().toLowerCase();
  const filtered = halls.filter(hall => {
    const matchesQuery = !query || hall.name.toLowerCase().includes(query) || hall.location.toLowerCase().includes(query);
    const matchesStatus = state.status === 'all' || hall.operationalStatus === state.status;
    const matchesLocation = state.location === 'all' || hall.location === state.location;
    return matchesQuery && matchesStatus && matchesLocation && capacityMatches(hall);
  });
  return filtered.sort((a, b) => {
    if (state.sort === 'name') return a.name.localeCompare(b.name);
    if (state.sort === 'capacity-desc') return b.capacity - a.capacity;
    if (state.sort === 'capacity-asc') return a.capacity - b.capacity;
    if (state.sort === 'price-desc') return (b.standardRentalPrice ?? -1) - (a.standardRentalPrice ?? -1);
    if (state.sort === 'price-asc') return (a.standardRentalPrice ?? Number.MAX_SAFE_INTEGER) - (b.standardRentalPrice ?? Number.MAX_SAFE_INTEGER);
    if (state.sort === 'preparation') return b.preparationMinutes - a.preparationMinutes;
    return b.dateAdded.localeCompare(a.dateAdded);
  });
}

function fallbackImageMarkup(hall) {
  if (hall.image) return `<img src="${escapeHtml(hall.image)}" alt="${escapeHtml(hall.name)}" loading="lazy" data-hall-image="${hall.id}">`;
  return `<span class="hall-image-fallback" role="img" aria-label="${escapeHtml(hall.name)} photograph unavailable">${icon('building')}</span>`;
}

function facilityMarkup(facilities) {
  if (!facilities.length) return '<span class="facility-badge">No facilities listed</span>';
  const visible = facilities.slice(0, 3);
  return visible.map(facility => `<span class="facility-badge">${escapeHtml(facility)}</span>`).join('') +
    (facilities.length > 3 ? `<span class="facility-badge more">+${facilities.length - 3} more</span>` : '');
}

function hallStatusMarkup(status) {
  return `<span class="operational-status ${statusClass(status)}">${escapeHtml(status)}</span>`;
}

function moreMenuMarkup(hall) {
  return `<div class="more-action-anchor"><button class="more-button" type="button" aria-label="More actions for ${escapeHtml(hall.name)}" aria-expanded="false" data-more="${hall.id}">${icon('more')}</button><div class="more-menu" data-more-menu="${hall.id}" hidden><button type="button" data-view-hall="${hall.id}">View Hall Details</button><button type="button" data-edit-hall="${hall.id}">Edit Hall</button><button type="button" data-schedule-hall="${hall.id}">View Reservation Schedule</button><button type="button" data-status-hall="${hall.id}">Change Operational Status</button></div></div>`;
}

function renderCards(filtered) {
  if (!filtered.length) {
    elements.cardView.innerHTML = emptyMarkup();
    return;
  }
  const pageSize = 9;
  const start = (state.page - 1) * pageSize;
  const pageItems = filtered.slice(start, start + pageSize);
  elements.cardView.innerHTML = `<div class="hall-card-grid">${pageItems.map(hall => `
    <article class="hall-card">
      <div class="hall-image-wrap">${fallbackImageMarkup(hall)}<div class="hall-card-status">${hallStatusMarkup(hall.operationalStatus)}</div></div>
      <div class="hall-card-body">
        <div class="hall-card-title"><h3 title="${escapeHtml(hall.name)}">${escapeHtml(hall.name)}</h3></div>
        <div class="hall-location">${icon('pin')}<span>${escapeHtml(hall.location)}</span></div>
        <div class="hall-details-row"><div class="hall-detail"><span>Maximum capacity</span><strong>${hall.capacity} guests</strong></div><div class="hall-detail"><span>Preparation time</span><strong>${hall.preparationMinutes} minutes</strong></div></div>
        <div class="facility-row">${facilityMarkup(hall.facilities)}</div>
        <div class="rental-row"><div><span>Standard rental price</span><strong class="${hall.standardRentalPrice == null ? 'not-configured' : ''}">${money(hall.standardRentalPrice)}</strong></div><div class="card-actions"><button class="card-action primary" type="button" data-view-hall="${hall.id}">View Details</button><button class="card-action" type="button" data-edit-hall="${hall.id}">Edit Hall</button>${moreMenuMarkup(hall)}</div></div>
      </div>
    </article>`).join('')}</div>`;
}

function renderTable(filtered) {
  if (!filtered.length) {
    elements.tableBody.innerHTML = `<tr><td colspan="8">${emptyMarkup('table')}</td></tr>`;
    return;
  }
  const pageSize = 10;
  const start = (state.page - 1) * pageSize;
  const pageItems = filtered.slice(start, start + pageSize);
  elements.tableBody.innerHTML = pageItems.map(hall => `
    <tr>
      <td><div class="table-hall">${hall.image ? `<img src="${escapeHtml(hall.image)}" alt="" data-hall-image="${hall.id}" loading="lazy">` : `<span class="summary-icon slate">${icon('building')}</span>`}<strong>${escapeHtml(hall.name)}</strong></div></td>
      <td>${escapeHtml(hall.location)}</td>
      <td>${hall.capacity} guests</td>
      <td class="${hall.standardRentalPrice == null ? 'not-configured' : ''}">${money(hall.standardRentalPrice)}</td>
      <td>${hall.preparationMinutes} minutes</td>
      <td>${hallStatusMarkup(hall.operationalStatus)}</td>
      <td>${new Intl.DateTimeFormat('en-TZ', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(`${hall.dateAdded}T12:00:00`))}</td>
      <td><div class="table-actions"><button type="button" data-view-hall="${hall.id}">View</button><button type="button" data-edit-hall="${hall.id}">Edit</button>${moreMenuMarkup(hall)}</div></td>
    </tr>`).join('');
}

function emptyMarkup(table = '') {
  const hasFilters = state.query || state.status !== 'all' || state.location !== 'all' || state.capacity !== 'all';
  const title = halls.length === 0 ? 'No halls have been registered' : 'No halls match your filters';
  const copy = halls.length === 0
    ? 'No social halls have been registered yet.'
    : 'Try changing or clearing the current hall search and filters.';
  const action = halls.length === 0 ? '<button type="button" data-add-hall>Add New Hall</button>' : '<button type="button" data-clear-empty>Clear Filters</button>';
  const markup = `<div class="${table === 'table' ? 'listing-empty table-empty' : 'listing-empty'}"><div class="empty-inner">${icon('building')}<h3>${title}</h3><p>${copy}</p>${action}</div></div>`;
  return hasFilters || halls.length === 0 ? markup : '';
}

function renderPagination(filtered) {
  const pageSize = state.view === 'card' ? 9 : 10;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  state.page = Math.min(state.page, totalPages);
  const start = filtered.length ? (state.page - 1) * pageSize + 1 : 0;
  const end = Math.min(state.page * pageSize, filtered.length);
  let pageButtons = '';
  for (let page = 1; page <= totalPages; page += 1) {
    pageButtons += `<button class="page-button ${page === state.page ? 'active' : ''}" type="button" data-page-number="${page}" ${page === state.page ? 'aria-current="page"' : ''}>${page}</button>`;
  }
  elements.pagination.innerHTML = `<div class="page-range">Showing ${start}–${end} of ${filtered.length} matching halls</div><div class="page-controls"><button class="page-button" type="button" data-page-number="prev" ${state.page === 1 ? 'disabled' : ''}>‹ <span class="sr-only">Previous</span></button>${pageButtons}<button class="page-button" type="button" data-page-number="next" ${state.page === totalPages ? 'disabled' : ''}><span class="sr-only">Next</span> ›</button></div>`;
}

function render() {
  const filtered = getFilteredHalls();
  elements.count.textContent = `${filtered.length} ${filtered.length === 1 ? 'hall' : 'halls'}`;
  elements.description.textContent = filtered.length === halls.length ? 'registered in the API' : 'matching your filters';
  renderSummary();
  renderCards(filtered);
  renderTable(filtered);
  renderPagination(filtered);

  const cardActive = state.view === 'card';
  elements.cardView.hidden = !cardActive;
  elements.tableView.hidden = cardActive;
  document.querySelectorAll('[data-view]').forEach(button => {
    const active = button.dataset.view === state.view;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function resetFilters() {
  state.query = '';
  state.status = 'all';
  state.location = 'all';
  state.capacity = 'all';
  state.sort = 'recent';
  state.page = 1;
  elements.search.value = '';
  elements.status.value = 'all';
  elements.location.value = 'all';
  elements.capacity.value = 'all';
  elements.sort.value = 'recent';
  render();
}

function showToast(message, error = false) {
  const toast = document.createElement('div');
  toast.className = `toast${error ? ' error' : ''}`;
  toast.textContent = message;
  document.querySelector('#toast-region').append(toast);
  window.setTimeout(() => toast.remove(), 3500);
}

function openDialog(title, description, body) {
  elements.dialogContent.innerHTML = `<div class="dialog-heading"><div class="eyebrow">SHEMS PROTOTYPE</div><h2 id="halls-dialog-title">${escapeHtml(title)}</h2><p>${escapeHtml(description)}</p></div>${body}`;
  elements.dialog.showModal();
}

function closeDialog() {
  if (elements.dialog.open) elements.dialog.close();
}

function findHall(id) {
  return halls.find(hall => hall.id === id);
}

function navigateToRegistration() {
  window.location.href = './add-hall.html';
}

function showHallDetails(hallId) {
  if (!findHall(hallId)) return;
  window.location.href = `./hall-details.html?id=${encodeURIComponent(hallId)}`;
}

function showPrototype(name, hallId) {
  const hall = hallId ? findHall(hallId) : null;
  openDialog(name, hall ? `${hall.name} · This future milestone interaction is represented as a prototype placeholder.` : 'This future milestone interaction is represented as a prototype placeholder.', '<div class="dialog-actions"><button type="button" data-close-halls-dialog>Close</button></div>');
}

function showStatusDialog(hallId) {
  const hall = findHall(hallId);
  if (!hall) return;
  const statuses = ['Active', 'Maintenance', 'Inactive'];
  openDialog('Change Operational Status', 'Changing operational status does not cancel existing reservations.', `<p style="color:#64748B;font-size:10px">Are you sure you want to change <strong>${escapeHtml(hall.name)}</strong> to a different operational status?</p><div class="status-dialog-options">${statuses.map(status => `<button type="button" data-selected-status="${status}" class="${status === hall.operationalStatus ? 'active' : ''}">${status}</button>`).join('')}</div><div class="dialog-actions"><button type="button" data-close-halls-dialog>Cancel</button><button class="confirm-button" type="button" data-confirm-status="${hall.id}" disabled>Change status</button></div>`);
}

function closeMenus(exceptId = '') {
  document.querySelectorAll('[data-more-menu]').forEach(menu => {
    if (menu.dataset.moreMenu !== exceptId) menu.hidden = true;
  });
  document.querySelectorAll('[data-more]').forEach(button => {
    if (button.dataset.more !== exceptId) button.setAttribute('aria-expanded', 'false');
  });
}

function closeTopMenus(except = '') {
  document.querySelectorAll('[data-menu]').forEach(menu => {
    if (menu.dataset.menu !== except) menu.hidden = true;
  });
  document.querySelectorAll('[data-menu-trigger]').forEach(button => {
    if (button.dataset.menuTrigger !== except) button.setAttribute('aria-expanded', 'false');
  });
}

elements.search.value = state.query;
loadHalls().then(records => {
  halls = records;
  populateLocations();
  render();
}).catch(error => {
  elements.count.textContent = 'Unavailable';
  elements.description.textContent = 'Could not load halls from the API';
  elements.cardView.innerHTML = `<div class="listing-empty"><div class="empty-inner">${icon('close')}<h3>Could not load halls</h3><p>${escapeHtml(error.message)}</p></div></div>`;
  elements.tableBody.innerHTML = `<tr><td colspan="8">${escapeHtml(error.message)}</td></tr>`;
});
document.querySelector('#footer-year').textContent = new Date().getFullYear();
const createdHallName = sessionStorage.getItem('shems-created-hall-name');
if (createdHallName) {
  sessionStorage.removeItem('shems-created-hall-name');
  showToast(`${createdHallName} was added to the hall listing.`);
}

document.querySelectorAll('[data-icon]').forEach(element => {
  element.innerHTML = icon(element.dataset.icon);
});

elements.search.addEventListener('input', event => {
  state.query = event.target.value;
  state.page = 1;
  render();
});
elements.status.addEventListener('change', event => { state.status = event.target.value; state.page = 1; render(); });
elements.location.addEventListener('change', event => { state.location = event.target.value; state.page = 1; render(); });
elements.capacity.addEventListener('change', event => { state.capacity = event.target.value; state.page = 1; render(); });
elements.sort.addEventListener('change', event => { state.sort = event.target.value; state.page = 1; render(); });
document.querySelector('#clear-filters').addEventListener('click', resetFilters);
document.querySelector('#add-hall-button').addEventListener('click', navigateToRegistration);

document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => {
  state.view = button.dataset.view;
  state.page = 1;
  sessionStorage.setItem('shems-halls-view', state.view);
  render();
}));

document.querySelectorAll('[data-sort-column]').forEach(button => button.addEventListener('click', () => {
  const sort = button.dataset.sortColumn;
  state.sort = sort === 'preparation' ? 'preparation' : sort;
  elements.sort.value = ['recent', 'name', 'capacity-desc', 'capacity-asc', 'price-desc', 'price-asc', 'preparation'].includes(state.sort) ? state.sort : 'recent';
  state.page = 1;
  render();
}));

document.querySelector('[data-toggle-sidebar]').addEventListener('click', () => {
  if (window.matchMedia('(max-width: 650px)').matches) {
    const open = document.querySelector('#sidebar').classList.toggle('mobile-open');
    document.querySelector('[data-close-drawer]').hidden = !open;
    document.querySelector('[data-toggle-sidebar]').setAttribute('aria-expanded', String(open));
  } else {
    const collapsed = document.querySelector('#sidebar').classList.toggle('is-collapsed');
    document.querySelector('[data-toggle-sidebar]').setAttribute('aria-expanded', String(!collapsed));
  }
});
document.querySelector('[data-close-drawer]').addEventListener('click', () => {
  document.querySelector('#sidebar').classList.remove('mobile-open');
  document.querySelector('[data-close-drawer]').hidden = true;
});

document.querySelectorAll('[data-nav-page]').forEach(button => button.addEventListener('click', () => {
  if (button.dataset.navPage === 'Social Halls') {
    document.querySelector('#sidebar').classList.remove('mobile-open');
    document.querySelector('[data-close-drawer]').hidden = true;
  } else navigateToPage(button.dataset.navPage);
}));

elements.globalSearch.addEventListener('input', event => {
  const query = event.target.value.trim().toLowerCase();
  if (!query) {
    elements.globalResults.hidden = true;
    return;
  }
  const matches = halls.filter(hall =>
    hall.name.toLowerCase().includes(query) ||
    hall.location.toLowerCase().includes(query)
  ).slice(0, 6);
  elements.globalResults.hidden = false;
  elements.globalResults.innerHTML = matches.length
    ? matches.map(hall => `<button class="search-result" type="button" data-global-hall="${hall.id}"><span>${escapeHtml(hall.name)}</span><small>Social hall</small></button>`).join('')
    : '<div class="empty-state">No matching hall records.</div>';
});

document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    elements.globalSearch.focus();
  }
  if (event.key === 'Escape') {
    elements.globalResults.hidden = true;
    closeTopMenus();
    closeMenus();
    document.querySelector('#sidebar').classList.remove('mobile-open');
    document.querySelector('[data-close-drawer]').hidden = true;
  }
});

document.addEventListener('click', event => {
  const topTrigger = event.target.closest('[data-menu-trigger]');
  if (topTrigger) {
    const name = topTrigger.dataset.menuTrigger;
    const menu = document.querySelector(`[data-menu="${name}"]`);
    const open = menu.hidden;
    closeTopMenus(name);
    menu.hidden = !open;
    topTrigger.setAttribute('aria-expanded', String(open));
    return;
  }
  const globalHall = event.target.closest('[data-global-hall]');
  if (globalHall) {
    elements.globalResults.hidden = true;
    elements.globalSearch.value = '';
    showHallDetails(globalHall.dataset.globalHall);
    return;
  }
  const more = event.target.closest('[data-more]');
  if (more) {
    const id = more.dataset.more;
    const menu = document.querySelector(`[data-more-menu="${id}"]`);
    const open = menu.hidden;
    closeMenus(id);
    menu.hidden = !open;
    more.setAttribute('aria-expanded', String(open));
    return;
  }
  const add = event.target.closest('[data-add-hall]');
  if (add) return navigateToRegistration();
  const clearEmpty = event.target.closest('[data-clear-empty]');
  if (clearEmpty) return resetFilters();
  const viewHall = event.target.closest('[data-view-hall]');
  if (viewHall) return showHallDetails(viewHall.dataset.viewHall);
  const editHall = event.target.closest('[data-edit-hall]');
  if (editHall) return window.location.href = `./edit-hall.html?id=${encodeURIComponent(editHall.dataset.editHall)}`;
  const scheduleHall = event.target.closest('[data-schedule-hall]');
  if (scheduleHall) return window.location.href = `./reservations.html?hall=${encodeURIComponent(scheduleHall.dataset.scheduleHall)}`;
  const statusHall = event.target.closest('[data-status-hall]');
  if (statusHall) return showStatusDialog(statusHall.dataset.statusHall);
  const closeButton = event.target.closest('[data-close-halls-dialog]');
  if (closeButton) return closeDialog();
  const selectedStatus = event.target.closest('[data-selected-status]');
  if (selectedStatus) {
    document.querySelectorAll('[data-selected-status]').forEach(button => button.classList.remove('active'));
    selectedStatus.classList.add('active');
    const confirm = document.querySelector('[data-confirm-status]');
    confirm.disabled = false;
    confirm.dataset.nextStatus = selectedStatus.dataset.selectedStatus;
    return;
  }
  const confirmStatus = event.target.closest('[data-confirm-status]');
  if (confirmStatus) {
    const hall = findHall(confirmStatus.dataset.confirmStatus);
    const nextStatus = confirmStatus.dataset.nextStatus;
    if (hall && nextStatus) {
      updateHallStatus(hall.id, nextStatus).then(updated => {
        hall.operationalStatus = updated.operationalStatus;
        render();
        closeDialog();
        showToast(`${hall.name} changed to ${nextStatus}. Existing reservations were not cancelled.`);
      }).catch(error => showToast(`Could not update hall status: ${error.message}`, true));
    }
    return;
  }
  const pageNumber = event.target.closest('[data-page-number]');
  if (pageNumber) {
    if (pageNumber.disabled) return;
    if (pageNumber.dataset.pageNumber === 'prev') state.page -= 1;
    else if (pageNumber.dataset.pageNumber === 'next') state.page += 1;
    else state.page = Number(pageNumber.dataset.pageNumber);
    render();
    return;
  }
  const prototype = event.target.closest('[data-prototype]');
  if (prototype) {
    closeTopMenus();
    return showToast(`${prototype.dataset.prototype} is a prototype action.`);
  }
  if (!event.target.closest('.menu-anchor')) closeTopMenus();
  if (!event.target.closest('.more-action-anchor')) closeMenus();
});

elements.dialog.addEventListener('click', event => {
  if (event.target === elements.dialog) closeDialog();
});

document.addEventListener('error', event => {
  if (event.target.matches('[data-hall-image]')) {
    event.target.src = '../assets/images/halls/fallback.svg';
  }
}, true);

window.addEventListener('resize', () => {
  if (!window.matchMedia('(max-width: 650px)').matches) {
    document.querySelector('#sidebar').classList.remove('mobile-open');
    document.querySelector('[data-close-drawer]').hidden = true;
  }
});
