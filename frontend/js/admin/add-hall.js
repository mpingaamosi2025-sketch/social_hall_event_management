import { createHall, loadHalls } from './hall-data.js';
import { navigateToPage } from './page-navigation.js';

const iconPaths = {
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  building: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 21v-4h6v4M8 7h1m6 0h1M8 11h1m6 0h1"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 4h.01M12 14h.01M16 14h.01M8 18h.01"/>',
  sparkles: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/>',
  wallet: '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18m-5 5h2"/>',
  chart: '<path d="M3 3v18h18M8 15l4-4 3 3 6-7"/>',
  'user-group': '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2"/><path d="M3 20v-1a6 6 0 0 1 12 0v1"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.4-2.4 1a7 7 0 0 0-1.7-1L14.5 3h-5L9 6.1a7 7 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.5a7 7 0 0 0 0 2l-2 1.5 2 3.4 2.4-1a7 7 0 0 0 1.7 1l.5 3.1h5l.5-3.1a7 7 0 0 0 1.7-1l2.4 1 2-3.4-2-1.5c.1-.3.1-.7.1-1Z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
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

const predefinedFacilities = [
  'Parking',
  'Air Conditioning',
  'Sound System',
  'Projector',
  'Public Address System',
  'Stage',
  'Kitchen',
  'Restrooms',
  'Garden',
  'Security',
  'Generator',
  'Wi-Fi'
];
const maxImageBytes = 5 * 1024 * 1024;
const maxStoredImageCharacters = 1_500_000;
let customFacilities = [];
let selectedImage = null;
let previewUrl = null;
let saving = false;
let dirty = false;

const form = document.querySelector('#hall-registration-form');
const elements = {
  name: document.querySelector('#hall-name'),
  location: document.querySelector('#hall-location'),
  description: document.querySelector('#hall-description'),
  capacity: document.querySelector('#hall-capacity'),
  price: document.querySelector('#hall-price'),
  preparation: document.querySelector('#preparation-minutes'),
  statusError: document.querySelector('#status-error'),
  customFacility: document.querySelector('#custom-facility'),
  customFacilityError: document.querySelector('#custom-facility-error'),
  customTags: document.querySelector('#custom-facility-tags'),
  selectedTags: document.querySelector('#selected-facility-tags'),
  imageInput: document.querySelector('#hall-image'),
  imagePreview: document.querySelector('#image-preview'),
  imageFallbackLabel: document.querySelector('#image-fallback-label'),
  imageError: document.querySelector('#hall-image-error'),
  removeImage: document.querySelector('#remove-image-button'),
  saveButton: document.querySelector('#save-hall-button'),
  errorSummary: document.querySelector('#form-error-summary'),
  globalSearch: document.querySelector('#global-search'),
  globalResults: document.querySelector('#search-results'),
  sidebar: document.querySelector('#sidebar'),
  scrim: document.querySelector('[data-close-drawer]')
};

function setError(input, message, errorElement) {
  input?.setAttribute('aria-invalid', String(Boolean(message)));
  if (errorElement) errorElement.textContent = message;
}

function selectedPredefinedFacilities() {
  return [...document.querySelectorAll('input[name="facilities"]:checked')].map(input => input.value);
}

function renderFacilityOptions() {
  document.querySelector('#facility-options').innerHTML = predefinedFacilities.map((facility, index) => {
    const id = `facility-${index}`;
    return `<label class="facility-option" for="${id}"><input id="${id}" type="checkbox" name="facilities" value="${escapeHtml(facility)}"><span>${escapeHtml(facility)}</span></label>`;
  }).join('');
}

function renderFacilityTags() {
  elements.customTags.innerHTML = customFacilities.map((facility, index) =>
    `<span class="custom-facility-tag">${escapeHtml(facility)}<button type="button" aria-label="Remove ${escapeHtml(facility)}" data-remove-facility="${index}">×</button></span>`
  ).join('');
  elements.selectedTags.innerHTML = selectedPredefinedFacilities()
    .map(facility => `<span class="selected-facility-tag">${escapeHtml(facility)}</span>`)
    .join('');
}

function addCustomFacility() {
  const value = elements.customFacility.value.trim();
  if (!value) {
    setError(elements.customFacility, 'Enter a facility name before adding it.', elements.customFacilityError);
    elements.customFacility.focus();
    return false;
  }
  const normalized = value.toLocaleLowerCase();
  const existsAsPredefined = selectedPredefinedFacilities().some(facility => facility.toLocaleLowerCase() === normalized);
  const existsAsCustom = customFacilities.some(facility => facility.toLocaleLowerCase() === normalized);
  if (existsAsPredefined || existsAsCustom) {
    setError(elements.customFacility, 'This facility is already selected.', elements.customFacilityError);
    elements.customFacility.focus();
    return false;
  }
  customFacilities.push(value);
  elements.customFacility.value = '';
  setError(elements.customFacility, '', elements.customFacilityError);
  renderFacilityTags();
  return true;
}

function updateDescriptionCount() {
  document.querySelector('#description-count').textContent = `${elements.description.value.length} / 500 characters`;
}

function validateText(input, errorElement, label) {
  if (!input.value.trim()) {
    setError(input, `${label} is required.`, errorElement);
    return false;
  }
  setError(input, '', errorElement);
  return true;
}

function validateWholeNumber(input, errorElement, label, min) {
  const value = input.value.trim();
  const numericValue = Number(value);
  if (!value || !Number.isInteger(numericValue) || numericValue < min) {
    const constraint = min === 0 ? 'a non-negative whole number' : 'a positive whole number';
    setError(input, `${label} must be ${constraint}.`, errorElement);
    return false;
  }
  setError(input, '', errorElement);
  return true;
}

function validatePrice() {
  const value = elements.price.value.trim();
  if (value && (!Number.isFinite(Number(value)) || Number(value) < 0)) {
    setError(elements.price, 'Price must be a non-negative number.', document.querySelector('#hall-price-error'));
    return false;
  }
  setError(elements.price, '', document.querySelector('#hall-price-error'));
  return true;
}

function validateStatus() {
  const status = form.querySelector('input[name="operationalStatus"]:checked');
  elements.statusError.textContent = status ? '' : 'Select an operational status.';
  form.querySelectorAll('input[name="operationalStatus"]').forEach(input => {
    input.setAttribute('aria-invalid', String(!status));
  });
  return Boolean(status);
}

function validateForm() {
  const fieldValidity = [
    validateText(elements.name, document.querySelector('#hall-name-error'), 'Hall name'),
    validateText(elements.location, document.querySelector('#hall-location-error'), 'Location'),
    validateText(elements.description, document.querySelector('#hall-description-error'), 'Hall description'),
    validateWholeNumber(elements.capacity, document.querySelector('#hall-capacity-error'), 'Maximum capacity', 1),
    validatePrice(),
    validateWholeNumber(elements.preparation, document.querySelector('#preparation-error'), 'Preparation duration', 0),
    validateStatus()
  ];
  const valid = fieldValidity.every(Boolean);

  const emptyFacility = customFacilities.some(facility => !facility.trim());
  if (emptyFacility) {
    setError(elements.customFacility, 'Remove or correct the empty custom facility.', elements.customFacilityError);
    return false;
  }
  if (!valid) {
    elements.errorSummary.hidden = false;
    elements.errorSummary.textContent = 'Please correct the highlighted fields before saving.';
    form.querySelector('[aria-invalid="true"]')?.focus();
    return false;
  }
  elements.errorSummary.hidden = true;
  elements.errorSummary.textContent = '';
  return true;
}

function showImageError(message) {
  elements.imageError.textContent = message;
  elements.imageInput.setAttribute('aria-invalid', String(Boolean(message)));
}

function clearPreviewUrl() {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = null;
}

function updateImagePreview(file) {
  clearPreviewUrl();
  selectedImage = file;
  if (!file) {
    elements.imagePreview.src = '../assets/images/halls/fallback.svg';
    elements.imagePreview.alt = 'Default hall image preview';
    elements.imageFallbackLabel.hidden = false;
    elements.removeImage.hidden = true;
    return;
  }
  previewUrl = URL.createObjectURL(file);
  elements.imagePreview.src = previewUrl;
  elements.imagePreview.alt = `${file.name} preview`;
  elements.imageFallbackLabel.hidden = true;
  elements.removeImage.hidden = false;
}

function validateImage(file) {
  if (!file) return true;
  const supportedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!supportedTypes.includes(file.type)) {
    showImageError('Choose a JPEG, PNG or WebP image.');
    return false;
  }
  if (file.size > maxImageBytes) {
    showImageError('Image must be 5 MB or smaller.');
    return false;
  }
  showImageError('');
  return true;
}

function loadImageForCanvas(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('The selected image could not be decoded.'));
    };
    image.src = url;
  });
}

async function imageDataForStorage(file) {
  const image = await loadImageForCanvas(file);
  let scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Image processing is unavailable in this browser.');

  let dataUrl = '';
  for (let attempt = 0; attempt < 8; attempt += 1) {
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const quality = Math.max(.45, .84 - attempt * .06);
    dataUrl = canvas.toDataURL('image/webp', quality);
    if (!dataUrl.startsWith('data:image/webp')) dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length <= maxStoredImageCharacters) return dataUrl;
    scale *= .8;
  }
  if (dataUrl.length > maxStoredImageCharacters) throw new Error('This image could not be prepared for browser storage. Try a smaller image.');
  return dataUrl;
}

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  document.querySelector('#toast-region').append(toast);
  window.setTimeout(() => toast.remove(), 3500);
}

function clearAllErrors() {
  document.querySelectorAll('.field-error').forEach(element => { element.textContent = ''; });
  document.querySelectorAll('[aria-invalid="true"]').forEach(element => element.removeAttribute('aria-invalid'));
  elements.errorSummary.hidden = true;
}

renderFacilityOptions();
renderFacilityTags();
document.querySelector('#footer-year').textContent = new Date().getFullYear();
document.querySelectorAll('[data-icon]').forEach(element => {
  element.innerHTML = icon(element.dataset.icon);
});
updateDescriptionCount();

elements.description.addEventListener('input', () => {
  updateDescriptionCount();
  setError(elements.description, '', document.querySelector('#hall-description-error'));
});

for (const input of [elements.name, elements.location]) {
  input.addEventListener('input', () => setError(input, '', document.querySelector(`#${input.id}-error`)));
}
for (const input of [elements.capacity, elements.preparation]) {
  input.addEventListener('input', () => setError(input, '', document.querySelector(input === elements.capacity ? '#hall-capacity-error' : '#preparation-error')));
}
elements.price.addEventListener('input', () => setError(elements.price, '', document.querySelector('#hall-price-error')));

document.querySelector('#facility-options').addEventListener('change', event => {
  const selected = event.target;
  if (selected.checked && customFacilities.some(facility =>
    facility.toLocaleLowerCase() === selected.value.toLocaleLowerCase()
  )) {
    selected.checked = false;
    setError(elements.customFacility, 'A custom facility already uses this name. Remove it before selecting the preset option.', elements.customFacilityError);
  }
  renderFacilityTags();
});
document.querySelector('#add-facility-button').addEventListener('click', addCustomFacility);
elements.customFacility.addEventListener('input', () => setError(elements.customFacility, '', elements.customFacilityError));
elements.customTags.addEventListener('click', event => {
  const remove = event.target.closest('[data-remove-facility]');
  if (!remove) return;
  customFacilities.splice(Number(remove.dataset.removeFacility), 1);
  renderFacilityTags();
});

elements.imageInput.addEventListener('change', () => {
  const [file] = elements.imageInput.files;
  if (!file) return;
  if (!validateImage(file)) {
    elements.imageInput.value = '';
    return;
  }
  updateImagePreview(file);
});
document.querySelector('#replace-image-button').addEventListener('click', () => elements.imageInput.click());
elements.removeImage.addEventListener('click', () => {
  elements.imageInput.value = '';
  updateImagePreview(null);
  showImageError('');
});

form.addEventListener('change', event => {
  dirty = true;
  if (event.target.name === 'operationalStatus') {
    elements.statusError.textContent = '';
    form.querySelectorAll('input[name="operationalStatus"]').forEach(input => input.removeAttribute('aria-invalid'));
  }
});

form.addEventListener('input', () => {
  dirty = true;
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (saving || !validateForm()) return;

  if (elements.customFacility.value.trim()) {
    if (!addCustomFacility()) return;
  }
  if (!validateImage(selectedImage)) return;

  saving = true;
  elements.saveButton.disabled = true;
  elements.saveButton.innerHTML = '<span class="save-spinner" aria-hidden="true"></span>Saving…';
  clearAllErrors();

  try {
    const selectedStatus = form.querySelector('input[name="operationalStatus"]:checked').value;
    const image = selectedImage
      ? await imageDataForStorage(selectedImage)
      : '../assets/images/halls/fallback.svg';
    const hall = {
      name: elements.name.value.trim(),
      location: elements.location.value.trim(),
      description: elements.description.value.trim(),
      capacity: Number(elements.capacity.value),
      standardRentalPrice: elements.price.value.trim() ? Number(elements.price.value) : null,
      preparationMinutes: Number(elements.preparation.value),
      facilities: [...selectedPredefinedFacilities(), ...customFacilities],
      operationalStatus: selectedStatus,
      image,
    };
    const created = await createHall(hall);
    dirty = false;
    sessionStorage.setItem('shems-created-hall-name', created.name);
    window.location.href = './halls.html?created=1';
  } catch (error) {
    elements.errorSummary.hidden = false;
    elements.errorSummary.textContent = error instanceof Error
      ? `Could not save this hall to the API: ${error.message}`
      : 'Could not save this hall to the API. Please try again.';
    elements.saveButton.disabled = false;
    elements.saveButton.innerHTML = `${icon('check')}Save Hall`;
    saving = false;
  }
});

document.querySelector('[data-toggle-sidebar]').addEventListener('click', () => {
  if (window.matchMedia('(max-width: 650px)').matches) {
    const open = elements.sidebar.classList.toggle('mobile-open');
    elements.scrim.hidden = !open;
    document.querySelector('[data-toggle-sidebar]').setAttribute('aria-expanded', String(open));
  } else {
    const collapsed = elements.sidebar.classList.toggle('is-collapsed');
    document.querySelector('[data-toggle-sidebar]').setAttribute('aria-expanded', String(!collapsed));
  }
});
elements.scrim.addEventListener('click', () => {
  elements.sidebar.classList.remove('mobile-open');
  elements.scrim.hidden = true;
});

document.querySelectorAll('[data-nav-page]').forEach(button => button.addEventListener('click', () => {
  navigateToPage(button.dataset.navPage);
}));

elements.globalSearch.addEventListener('input', async () => {
  const query = elements.globalSearch.value.trim().toLocaleLowerCase();
  if (!query) {
    elements.globalResults.hidden = true;
    return;
  }
  let halls;
  try {
    halls = await loadHalls();
  } catch (error) {
    elements.globalResults.hidden = false;
    elements.globalResults.innerHTML = `<div class="empty-state">Hall search is unavailable: ${escapeHtml(error.message)}</div>`;
    return;
  }
  const matches = halls.filter(hall =>
    hall.name.toLocaleLowerCase().includes(query) ||
    hall.location.toLocaleLowerCase().includes(query)
  ).slice(0, 6);
  elements.globalResults.hidden = false;
  elements.globalResults.innerHTML = matches.length
    ? matches.map(hall => `<button class="search-result" type="button" data-global-hall="${escapeHtml(hall.id)}"><span>${escapeHtml(hall.name)}</span><small>Social hall</small></button>`).join('')
    : '<div class="empty-state">No matching halls found.</div>';
});
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    elements.globalSearch.focus();
  }
  if (event.key === 'Escape') {
    elements.globalResults.hidden = true;
    document.querySelectorAll('[data-menu]').forEach(menu => { menu.hidden = true; });
    elements.sidebar.classList.remove('mobile-open');
    elements.scrim.hidden = true;
  }
});
document.addEventListener('click', event => {
  const trigger = event.target.closest('[data-menu-trigger]');
  if (trigger) {
    const menu = document.querySelector(`[data-menu="${trigger.dataset.menuTrigger}"]`);
    const open = menu.hidden;
    document.querySelectorAll('[data-menu]').forEach(item => { item.hidden = true; });
    document.querySelectorAll('[data-menu-trigger]').forEach(item => item.setAttribute('aria-expanded', 'false'));
    menu.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    return;
  }
  const globalHall = event.target.closest('[data-global-hall]');
  if (globalHall) window.location.href = `./hall-details.html?id=${encodeURIComponent(globalHall.dataset.globalHall)}`;
  if (!event.target.closest('.menu-anchor')) {
    document.querySelectorAll('[data-menu]').forEach(menu => { menu.hidden = true; });
    document.querySelectorAll('[data-menu-trigger]').forEach(item => item.setAttribute('aria-expanded', 'false'));
  }
  const prototype = event.target.closest('[data-prototype]');
  if (prototype) showToast(`${prototype.dataset.prototype} is a prototype action.`);
});

window.addEventListener('resize', () => {
  if (!window.matchMedia('(max-width: 650px)').matches) {
    elements.sidebar.classList.remove('mobile-open');
    elements.scrim.hidden = true;
  }
});

window.addEventListener('beforeunload', event => {
  if (!dirty) return;
  event.preventDefault();
  event.returnValue = '';
});

setTimeout(() => {
  const hallCancel = document.querySelector('#cancel-hall-button');
  hallCancel?.addEventListener('click', event => {
    event.preventDefault();
    const formHasChanges = Array.from(form.elements).some(control => {
      if (control.type === 'checkbox' || control.type === 'radio') return control.checked;
      if (control.type === 'file') return control.files.length > 0;
      return Boolean(control.value && String(control.value).trim());
    }) || customFacilities.length > 0 || selectedImage !== null;
    if (!formHasChanges) {
      window.location.href = './halls.html';
      return;
    }
    document.querySelector('#unsaved-hall-dialog').showModal();
  });
}, 0);
setTimeout(() => {
  const back = document.querySelector('#back-to-halls-from-add');
  back?.addEventListener('click', event => {
    event.preventDefault();
    const hasChanges = Array.from(form.elements).some(control => {
      if (control.type === 'checkbox' || control.type === 'radio') return control.checked;
      if (control.type === 'file') return control.files.length > 0;
      return Boolean(control.value && String(control.value).trim());
    }) || customFacilities.length > 0 || selectedImage !== null;
    if (!hasChanges) {
      window.location.href = './halls.html';
      return;
    }
    document.querySelector('#unsaved-hall-dialog').showModal();
  });
}, 0);
document.querySelectorAll('[data-unsaved-hall]').forEach(button => button.addEventListener('click', () => {
  const dialog = document.querySelector('#unsaved-hall-dialog');
  dialog.close();
  if (button.dataset.unsavedHall === 'discard') {
    dirty = false;
    window.location.href = './halls.html';
  }
}));

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const dialog = document.querySelector('#unsaved-hall-dialog');
  if (dialog.open) dialog.close();
});
