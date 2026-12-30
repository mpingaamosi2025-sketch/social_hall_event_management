const API_BASE = document.querySelector('meta[name="shems-api-base"]')?.content?.trim().replace(/\/$/, '')
  || 'http://localhost:8080/api';
const FALLBACK_IMAGE = '../assets/images/halls/tanzania-kibo-peak-palace.jpg';
const page = document.body.dataset.publicPage;
const state = { halls: [], workspace: null };

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function money(value) {
  if (value === null || value === undefined) return 'Contact us';
  return `TZS ${new Intl.NumberFormat('en-TZ', { maximumFractionDigits: 0 }).format(Number(value))}`;
}

function dateValue(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

async function apiRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers
      }
    });
  } catch (error) {
    throw new Error(`Could not connect to SHEMS. Please try again later. ${error instanceof Error ? error.message : ''}`);
  }
  const text = response.status === 204 ? '' : await response.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      throw new Error(`SHEMS returned an unreadable response (HTTP ${response.status}).`);
    }
  }
  if (!response.ok) throw new Error(payload?.message || `SHEMS request failed (HTTP ${response.status}).`);
  return payload;
}

function hallCard(hall) {
  const image = hall.image || FALLBACK_IMAGE;
  const facilities = (hall.facilities || []).slice(0, 3).map(escapeHtml).join(' · ');
  return `<article class="hall-card">
    <a class="hall-card-image" href="./public-hall-details.html?id=${encodeURIComponent(hall.id)}" aria-label="View ${escapeHtml(hall.name)} details">
      <img src="${escapeHtml(image)}" alt="${escapeHtml(hall.name)}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}'">
      <span class="hall-capacity-tag">Up to ${hall.capacity} guests</span>
    </a>
    <div class="hall-card-body">
      <div class="hall-card-location">${escapeHtml(hall.location)}</div>
      <h3>${escapeHtml(hall.name)}</h3>
      <p class="hall-card-description">${escapeHtml(hall.description)}</p>
      ${facilities ? `<p class="field-hint">${facilities}</p>` : ''}
      <div class="hall-card-bottom">
        <div class="hall-price"><small>Starting rental</small>${escapeHtml(money(hall.standardRentalPrice))}</div>
      </div>
      <div class="hall-card-actions">
        <a href="./public-hall-details.html?id=${encodeURIComponent(hall.id)}">View details</a>
        <a href="./public-booking.html?hallId=${encodeURIComponent(hall.id)}">Book this hall</a>
      </div>
    </div>
  </article>`;
}

function setMessage(element, message, isError = false) {
  element.className = `status-message${isError ? ' error' : ''}`;
  element.textContent = message;
}

async function loadWorkspace() {
  const workspace = await apiRequest('/public/settings');
  state.workspace = workspace;
  document.querySelectorAll('[data-organization]').forEach(element => {
    element.textContent = workspace.organization;
  });
  const email = document.querySelectorAll('[data-contact-email]');
  email.forEach(element => {
    element.textContent = workspace.contactEmail || 'Email contact not available';
    if (element instanceof HTMLAnchorElement) {
      element.href = workspace.contactEmail ? `mailto:${workspace.contactEmail}` : '#';
      element.toggleAttribute('aria-disabled', !workspace.contactEmail);
    }
  });
  document.querySelectorAll('[data-contact-phone]').forEach(element => {
    element.textContent = workspace.phone || 'Phone contact not available';
    if (element instanceof HTMLAnchorElement) {
      element.href = workspace.phone ? `tel:${workspace.phone.replace(/[^\d+]/g, '')}` : '#';
      element.toggleAttribute('aria-disabled', !workspace.phone);
    }
  });
}

async function loadHalls() {
  state.halls = await apiRequest('/public/halls');
  return state.halls;
}

function renderHomeHalls(halls) {
  const target = document.querySelector('#featured-halls');
  if (!halls.length) {
    setMessage(target, 'No active halls are listed right now. Please check back soon or contact our team.');
    return;
  }
  target.className = 'hall-grid';
  target.innerHTML = halls.slice(0, 3).map(hallCard).join('');
}

async function initHome() {
  const message = document.querySelector('#home-halls-message');
  try {
    const [halls] = await Promise.all([loadHalls(), loadWorkspace()]);
    renderHomeHalls(halls);
  } catch (error) {
    setMessage(message, error.message, true);
  }
}

function filteredHalls(halls) {
  const query = document.querySelector('#hall-search').value.trim().toLowerCase();
  const capacity = document.querySelector('#capacity-filter').value;
  const order = document.querySelector('#sort-filter').value;
  const result = halls.filter(hall => {
    const text = `${hall.name} ${hall.location} ${hall.description} ${(hall.facilities || []).join(' ')}`.toLowerCase();
    const matchesText = !query || text.includes(query);
    const matchesCapacity = capacity === 'all'
      || capacity === 'small' && hall.capacity <= 100
      || capacity === 'medium' && hall.capacity > 100 && hall.capacity <= 300
      || capacity === 'large' && hall.capacity > 300;
    return matchesText && matchesCapacity;
  });
  result.sort((left, right) => order === 'capacity'
    ? left.capacity - right.capacity
    : left.name.localeCompare(right.name));
  return result;
}

function renderListing() {
  const results = filteredHalls(state.halls);
  const target = document.querySelector('#hall-results');
  document.querySelector('#results-count').textContent = `${results.length} ${results.length === 1 ? 'hall' : 'halls'} found`;
  if (!results.length) {
    setMessage(target, state.halls.length
      ? 'No halls match your search. Try another name, location or capacity range.'
      : 'There are no active halls to show at the moment. Please check back soon.');
    return;
  }
  target.className = 'hall-grid';
  target.innerHTML = results.map(hallCard).join('');
}

async function initListing() {
  const target = document.querySelector('#hall-results');
  try {
    [state.halls] = await Promise.all([loadHalls(), loadWorkspace()]);
    renderListing();
  } catch (error) {
    setMessage(target, error.message, true);
    document.querySelector('#results-count').textContent = 'Halls could not be loaded';
  }
}

async function initHallDetails() {
  const target = document.querySelector('#hall-details');
  const id = new URLSearchParams(location.search).get('id');
  if (!id) {
    setMessage(target, 'Choose a social hall from the hall listing to see its details.', true);
    return;
  }
  try {
    const [hall] = await Promise.all([
      apiRequest(`/public/halls/${encodeURIComponent(id)}`),
      loadWorkspace()
    ]);
    document.title = `${hall.name} | ${state.workspace?.organization || 'SHEMS'}`;
    target.innerHTML = `<div class="breadcrumbs"><a href="./public-halls.html">Social halls</a><span>›</span><span>${escapeHtml(hall.name)}</span></div>
      <div class="detail-layout">
        <div><img class="detail-image" src="${escapeHtml(hall.image || FALLBACK_IMAGE)}" alt="${escapeHtml(hall.name)} venue" onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}'">
          <div class="detail-copy"><div class="eyebrow">${escapeHtml(hall.location)}</div><h2>${escapeHtml(hall.name)}</h2><p>${escapeHtml(hall.description)}</p>
          <div class="detail-facts"><div class="detail-fact"><span>Guest capacity</span><strong>Up to ${hall.capacity} guests</strong></div><div class="detail-fact"><span>Starting rental</span><strong>${escapeHtml(money(hall.standardRentalPrice))}</strong></div></div>
          <h3>Facilities</h3><div class="facility-list">${hall.facilities?.length ? hall.facilities.map(item => `<span class="facility-tag">${escapeHtml(item)}</span>`).join('') : '<span class="field-hint">Contact us to ask about available facilities.</span>'}</div></div>
        </div>
        <aside class="detail-cta"><h3>Planning an event?</h3><p>Send a reservation request. Our team will review it and contact you to confirm availability.</p><a class="button" href="./public-booking.html?hallId=${encodeURIComponent(hall.id)}">Request this hall</a><p class="field-hint" style="margin-top:13px">Submitting a request does not confirm a booking.</p></aside>
      </div>`;
  } catch (error) {
    setMessage(target, error.message, true);
  }
}

async function initBooking() {
  const form = document.querySelector('#booking-form');
  const hallSelect = form.elements.hallId;
  const error = document.querySelector('#booking-error');
  const submit = form.querySelector('button[type="submit"]');
  const requestedHall = new URLSearchParams(location.search).get('hallId') || '';
  document.querySelector('#event-date').min = dateValue();
  submit.disabled = true;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    error.textContent = '';
    if (!form.reportValidity()) return;

    const payload = {
      customerName: form.elements.customerName.value.trim(),
      customerPhone: form.elements.customerPhone.value.trim(),
      customerEmail: form.elements.customerEmail.value.trim(),
      hallId: hallSelect.value,
      eventName: form.elements.eventName.value.trim(),
      eventType: form.elements.eventType.value,
      eventDate: form.elements.eventDate.value,
      startTime: form.elements.startTime.value,
      endTime: form.elements.endTime.value,
      notes: form.elements.notes.value.trim()
    };

    submit.disabled = true;
    submit.textContent = 'Checking availability…';
    try {
      const query = new URLSearchParams({
        date: payload.eventDate,
        startTime: payload.startTime,
        endTime: payload.endTime
      });
      const availability = await apiRequest(`/public/halls/${encodeURIComponent(payload.hallId)}/availability?${query}`);
      if (!availability.available) {
        error.textContent = availability.message;
        return;
      }
      submit.textContent = 'Sending request…';
      const confirmation = await apiRequest('/public/reservations', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      location.href = `./booking-success.html?code=${encodeURIComponent(confirmation.reservationCode)}`;
    } catch (submitError) {
      error.textContent = submitError.message;
    } finally {
      submit.disabled = hallSelect.disabled || !hallSelect.value;
      submit.textContent = 'Send reservation request';
    }
  });
  try {
    const [halls] = await Promise.all([loadHalls(), loadWorkspace()]);
    hallSelect.innerHTML = `<option value="">Select a social hall</option>${halls.map(hall => `<option value="${escapeHtml(hall.id)}">${escapeHtml(hall.name)} · ${hall.capacity} guests</option>`).join('')}`;
    if (halls.some(hall => String(hall.id) === requestedHall)) hallSelect.value = requestedHall;
    if (!halls.length) {
      hallSelect.disabled = true;
      error.textContent = 'There are no active halls available for requests right now.';
    } else {
      submit.disabled = false;
      hallSelect.addEventListener('change', () => { submit.disabled = !hallSelect.value; });
    }
  } catch (loadError) {
    hallSelect.disabled = true;
    submit.disabled = true;
    error.textContent = loadError.message;
    return;
  }
}

async function initContact() {
  const message = document.querySelector('#contact-status');
  try {
    await loadWorkspace();
    message.textContent = '';
  } catch (error) {
    message.textContent = error.message;
    message.classList.add('error');
  }
}

async function initSuccess() {
  const code = new URLSearchParams(location.search).get('code');
  const reference = document.querySelector('#booking-reference');
  if (code) {
    reference.textContent = code;
  } else {
    reference.textContent = 'Reference unavailable';
    document.querySelector('#success-intro').textContent = 'Your request was submitted, but its reference could not be read from this page. Contact us if you need help.';
  }
  try {
    await loadWorkspace();
  } catch {
    return;
  }
}

async function initAbout() {
  const message = document.querySelector('#about-status');
  try {
    await loadWorkspace();
  } catch (error) {
    message.textContent = error.message;
    message.classList.add('error');
  }
}

document.querySelectorAll('[data-year]').forEach(element => {
  element.textContent = String(new Date().getFullYear());
});

document.querySelectorAll('.footer-bottom-inner > span:last-child').forEach(element => {
  element.insertAdjacentHTML('beforeend',
    ' · Venue photos: <a href="https://commons.wikimedia.org/wiki/File:New_Safari_Hotel,_Arusha,_Tanzania.jpg" target="_blank" rel="noopener noreferrer">ZSM (CC BY-SA 3.0)</a>, <a href="https://commons.wikimedia.org/wiki/File:Baraza_Zanzibar.jpg" target="_blank" rel="noopener noreferrer">Rob (CC BY 2.0)</a>, <a href="https://commons.wikimedia.org/wiki/File:Kibo_Peak_Palace_Hotels.jpg" target="_blank" rel="noopener noreferrer">Benson Tarimo (CC BY-SA 4.0)</a>');
});

const menuButton = document.querySelector('.mobile-menu-button');
const navigation = document.querySelector('#public-navigation');
menuButton?.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') !== 'true';
  menuButton.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('is-open', open);
});

if (page === 'home') initHome();
if (page === 'halls') {
  initListing();
  ['#hall-search', '#capacity-filter', '#sort-filter'].forEach(selector => {
    document.querySelector(selector).addEventListener(selector === '#hall-search' ? 'input' : 'change', renderListing);
  });
}
if (page === 'hall-details') initHallDetails();
if (page === 'booking') initBooking();
if (page === 'contact') initContact();
if (page === 'success') initSuccess();
if (page === 'about') initAbout();
