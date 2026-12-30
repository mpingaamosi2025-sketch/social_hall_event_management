import { loadHalls, updateHall } from './hall-data.js';
import { navigateToPage } from './page-navigation.js';

const iconPaths = {
  dashboard: '<rect x="3" y="3" width="7" height="7" rx="1"/>',
  building: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 21v-4h6v4M8 7h1m6 0h1M8 11h1m6 0h1"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/>',
  sparkles: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>'
};
const predefinedFacilities = ['Parking','Air Conditioning','Sound System','Projector','Public Address System','Stage','Kitchen','Restrooms','Garden','Security','Generator','Wi-Fi'];

function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || iconPaths.building}</svg>`;
}
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[character]);
}

const hallId = new URLSearchParams(window.location.search).get('id');
let halls = [];
let hall = null;
let customFacilities = [];
let originalImage = null;
let selectedImage = null;
let previewUrl = null;
let dirty = false;
let saving = false;
let destination = '';

const form = document.querySelector('#hall-edit-form');
const elements = {
  name: document.querySelector('#hall-name'),
  location: document.querySelector('#hall-location'),
  description: document.querySelector('#hall-description'),
  capacity: document.querySelector('#hall-capacity'),
  price: document.querySelector('#hall-price'),
  preparation: document.querySelector('#preparation-minutes'),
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
  errorSummary: document.querySelector('#form-error-summary')
};

function showToast(message, error = false) {
  const toast = document.createElement('div');
  toast.className = `toast${error ? ' error' : ''}`;
  toast.textContent = message;
  document.querySelector('#toast-region').append(toast);
  window.setTimeout(() => toast.remove(), 3500);
}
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
    const checked = hall.facilities?.some(selected => selected.toLocaleLowerCase() === facility.toLocaleLowerCase()) ? 'checked' : '';
    return `<label class="facility-option" for="${id}"><input id="${id}" type="checkbox" name="facilities" value="${escapeHtml(facility)}" ${checked}><span>${escapeHtml(facility)}</span></label>`;
  }).join('');
}
function renderFacilityTags() {
  elements.customTags.innerHTML = customFacilities.map((facility, index) =>
    `<span class="custom-facility-tag">${escapeHtml(facility)}<button type="button" aria-label="Remove ${escapeHtml(facility)}" data-remove-facility="${index}">×</button></span>`
  ).join('');
  elements.selectedTags.innerHTML = selectedPredefinedFacilities().map(facility => `<span class="selected-facility-tag">${escapeHtml(facility)}</span>`).join('');
}
function addCustomFacility() {
  const value = elements.customFacility.value.trim();
  if (!value) {
    setError(elements.customFacility, 'Enter a facility name before adding it.', elements.customFacilityError);
    return false;
  }
  const normalized = value.toLocaleLowerCase();
  if ([...selectedPredefinedFacilities(), ...customFacilities].some(facility => facility.toLocaleLowerCase() === normalized)) {
    setError(elements.customFacility, 'This facility is already selected.', elements.customFacilityError);
    return false;
  }
  customFacilities.push(value);
  elements.customFacility.value = '';
  setError(elements.customFacility, '', elements.customFacilityError);
  renderFacilityTags();
  dirty = true;
  return true;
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
  const number = Number(value);
  if (!value || !Number.isInteger(number) || number < min) {
    setError(input, `${label} must be ${min === 0 ? 'a non-negative' : 'a positive'} whole number.`, errorElement);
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
  document.querySelector('#status-error').textContent = status ? '' : 'Select an operational status.';
  form.querySelectorAll('input[name="operationalStatus"]').forEach(input => input.setAttribute('aria-invalid', String(!status)));
  return Boolean(status);
}
function validateForm() {
  const valid = [
    validateText(elements.name, document.querySelector('#hall-name-error'), 'Hall name'),
    validateText(elements.location, document.querySelector('#hall-location-error'), 'Location'),
    validateText(elements.description, document.querySelector('#hall-description-error'), 'Hall description'),
    validateWholeNumber(elements.capacity, document.querySelector('#hall-capacity-error'), 'Maximum capacity', 1),
    validatePrice(),
    validateWholeNumber(elements.preparation, document.querySelector('#preparation-error'), 'Preparation duration', 0),
    validateStatus()
  ].every(Boolean);
  if (!valid) {
    elements.errorSummary.hidden = false;
    elements.errorSummary.textContent = 'Please correct the highlighted fields before saving.';
    form.querySelector('[aria-invalid="true"]')?.focus();
  } else {
    elements.errorSummary.hidden = true;
  }
  return valid;
}

function clearPreviewUrl() {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = null;
}
function updateImagePreview(file) {
  clearPreviewUrl();
  selectedImage = file;
  if (!file) {
    elements.imagePreview.src = originalImage || '../assets/images/halls/fallback.svg';
    elements.imagePreview.alt = hall.name ? `${hall.name} image` : 'Hall image';
    elements.imageFallbackLabel.hidden = originalImage ? true : false;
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
  if (!['image/jpeg','image/png','image/webp'].includes(file.type)) {
    elements.imageError.textContent = 'Choose a JPEG, PNG or WebP image.';
    return false;
  }
  if (file.size > 5 * 1024 * 1024) {
    elements.imageError.textContent = 'Image must be 5 MB or smaller.';
    return false;
  }
  elements.imageError.textContent = '';
  return true;
}
function loadImageForCanvas(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('The selected image could not be decoded.')); };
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
    context.clearRect(0,0,canvas.width,canvas.height);
    context.drawImage(image,0,0,canvas.width,canvas.height);
    dataUrl = canvas.toDataURL('image/webp', Math.max(.45,.84-attempt*.06));
    if (!dataUrl.startsWith('data:image/webp')) dataUrl = canvas.toDataURL('image/jpeg', .84);
    if (dataUrl.length <= 1_500_000) return dataUrl;
    scale *= .8;
  }
  throw new Error('This image could not be prepared for browser storage.');
}

function renderNotFound(message = 'The hall ID is missing or does not exist.') {
  document.querySelector('.registration-content').innerHTML = `<section class="details-card details-empty"><div class="eyebrow">INVALID HALL REFERENCE</div><h2>Cannot edit this hall</h2><p>${escapeHtml(message)}</p><a href="./halls.html">Back to Social Halls</a></section>`;
}

loadHalls().then(records => {
  halls = records;
  hall = halls.find(item => item.id === hallId);
  if (!hall) {
    renderNotFound();
  } else {
    originalImage = hall.image || null;
    elements.name.value = hall.name || '';
    elements.location.value = hall.location || '';
    elements.description.value = hall.description || '';
    elements.capacity.value = hall.capacity ?? '';
    elements.price.value = hall.standardRentalPrice ?? '';
    elements.preparation.value = hall.preparationMinutes ?? '';
    document.querySelector('#description-count').textContent = `${elements.description.value.length} / 500 characters`;
    customFacilities = (hall.facilities || []).filter(facility => !predefinedFacilities.some(preset => preset.toLocaleLowerCase() === facility.toLocaleLowerCase()));
    renderFacilityOptions();
    renderFacilityTags();
    const statusInput = form.querySelector(`input[name="operationalStatus"][value="${CSS.escape(hall.operationalStatus)}"]`);
    if (statusInput) statusInput.checked = true;
    if (originalImage) {
      elements.imagePreview.src = originalImage;
      elements.imagePreview.alt = `${hall.name} image`;
      elements.imageFallbackLabel.hidden = true;
    } else {
      elements.removeImage.hidden = true;
    }
    document.querySelector('#back-to-details').href = `./hall-details.html?id=${encodeURIComponent(hall.id)}`;
  }
}).catch(error => renderNotFound(error instanceof Error ? error.message : 'Could not load halls from the API.'));

document.querySelectorAll('[data-icon]').forEach(element => { element.innerHTML = icon(element.dataset.icon); });

form?.addEventListener('input', event => {
  dirty = true;
  if (event.target === elements.description) document.querySelector('#description-count').textContent = `${elements.description.value.length} / 500 characters`;
});
form?.addEventListener('change', event => {
  dirty = true;
  if (event.target.name === 'operationalStatus') document.querySelector('#status-error').textContent = '';
  if (event.target.name === 'facilities') renderFacilityTags();
});
document.querySelector('#add-facility-button')?.addEventListener('click', addCustomFacility);
elements.customTags?.addEventListener('click', event => {
  const remove = event.target.closest('[data-remove-facility]');
  if (!remove) return;
  customFacilities.splice(Number(remove.dataset.removeFacility), 1);
  dirty = true;
  renderFacilityTags();
});
elements.imageInput?.addEventListener('change', () => {
  const [file] = elements.imageInput.files;
  if (!file) return;
  if (!validateImage(file)) {
    elements.imageInput.value = '';
    return;
  }
  dirty = true;
  updateImagePreview(file);
});
document.querySelector('#replace-image-button')?.addEventListener('click', () => elements.imageInput.click());
elements.removeImage?.addEventListener('click', () => {
  selectedImage = null;
  elements.imageInput.value = '';
  originalImage = null;
  dirty = true;
  elements.imagePreview.src = '../assets/images/halls/fallback.svg';
  elements.imageFallbackLabel.hidden = false;
  elements.removeImage.hidden = true;
});

form?.addEventListener('submit', async event => {
  event.preventDefault();
  if (saving || !hall) return;
  if (elements.customFacility.value.trim() && !addCustomFacility()) return;
  if (!validateForm()) return;
  if (!validateImage(selectedImage)) return;

  saving = true;
  elements.saveButton.disabled = true;
  elements.saveButton.textContent = 'Saving…';
  try {
    const image = selectedImage ? await imageDataForStorage(selectedImage) : (originalImage || null);
    const updated = {
      ...hall,
      name: elements.name.value.trim(),
      location: elements.location.value.trim(),
      description: elements.description.value.trim(),
      capacity: Number(elements.capacity.value),
      standardRentalPrice: elements.price.value.trim() ? Number(elements.price.value) : null,
      preparationMinutes: Number(elements.preparation.value),
      facilities: [...selectedPredefinedFacilities(), ...customFacilities],
      operationalStatus: form.querySelector('input[name="operationalStatus"]:checked').value,
      image
    };
    const saved = await updateHall(hall.id, updated);
    dirty = false;
    sessionStorage.setItem('shems-updated-hall-name', saved.name);
    window.location.href = `./hall-details.html?id=${encodeURIComponent(saved.id)}&updated=1`;
  } catch (error) {
    elements.errorSummary.hidden = false;
    elements.errorSummary.textContent = `Could not save this hall to the API: ${error instanceof Error ? error.message : 'Unknown API error.'}`;
    elements.saveButton.disabled = false;
    elements.saveButton.textContent = 'Save Changes';
    saving = false;
  }
});

function confirmNavigation(url) {
  if (!dirty) {
    window.location.href = url;
    return;
  }
  destination = url;
  document.querySelector('#unsaved-dialog').showModal();
}
document.querySelector('#cancel-edit-button')?.addEventListener('click', () => confirmNavigation(`./hall-details.html?id=${encodeURIComponent(hall?.id || '')}`));
document.querySelector('#back-to-details')?.addEventListener('click', event => {
  event.preventDefault();
  confirmNavigation(event.currentTarget.href);
});
document.querySelectorAll('[data-unsaved]').forEach(button => button.addEventListener('click', () => {
  const dialog = document.querySelector('#unsaved-dialog');
  dialog.close();
  if (button.dataset.unsaved === 'discard') {
    dirty = false;
    window.location.href = destination;
  }
}));
window.addEventListener('beforeunload', event => {
  if (!dirty) return;
  event.preventDefault();
  event.returnValue = '';
});

document.querySelector('[data-toggle-sidebar]').addEventListener('click', () => {
  if (window.matchMedia('(max-width: 650px)').matches) document.querySelector('#sidebar').classList.toggle('mobile-open');
  else document.querySelector('#sidebar').classList.toggle('is-collapsed');
});
document.querySelector('[data-close-drawer]').addEventListener('click', () => {
  document.querySelector('#sidebar').classList.remove('mobile-open');
  document.querySelector('[data-close-drawer]').hidden = true;
});

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const dialog = document.querySelector('#unsaved-dialog');
  if (dialog.open) dialog.close();
  document.querySelector('#sidebar').classList.remove('mobile-open');
  document.querySelector('[data-close-drawer]').hidden = true;
});

document.querySelectorAll('[data-nav-page]').forEach(button => button.addEventListener('click', () => {
  navigateToPage(button.dataset.navPage);
}));
