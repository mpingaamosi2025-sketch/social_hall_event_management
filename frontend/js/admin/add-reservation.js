import { loadHalls } from './hall-data.js';
import { loadReservations, createReservation, checkReservationAvailability } from './reservation-data.js';
import { validateSameDaySchedule } from './reservation-scheduler.js';
import { navigateToPage } from './page-navigation.js';

const icons={dashboard:'<rect x="3" y="3" width="7" height="7" rx="1"/>',building:'<rect x="4" y="3" width="16" height="18" rx="2"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>'};
function icon(name){return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]||icons.calendar}</svg>`;}
function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);}
function money(value){return value==null?'Not configured':`TZS ${new Intl.NumberFormat('en-TZ',{maximumFractionDigits:2}).format(value)}`;}

let halls=[];let reservations=[];let availabilityResult=null;let saving=false;let reservationStoreError=null;let dirty=false;
const form=document.querySelector('#reservation-form');
const fields={
  customerName:document.querySelector('#customer-name'),phone:document.querySelector('#customer-phone'),email:document.querySelector('#customer-email'),
  hall:document.querySelector('#hall-id'),eventType:document.querySelector('#event-type'),customType:document.querySelector('#custom-event-type'),
  date:document.querySelector('#event-date'),start:document.querySelector('#start-time'),end:document.querySelector('#end-time'),notes:document.querySelector('#reservation-notes')
};
function setError(input,message,id){input.setAttribute('aria-invalid',String(Boolean(message)));if(id){const error=document.querySelector(id);if(error)error.textContent=message;}}
function showToast(message,error=false){const toast=document.createElement('div');toast.className=`toast${error?' error':''}`;toast.textContent=message;document.querySelector('#toast-region').append(toast);window.setTimeout(()=>toast.remove(),3500);}

function showLoadError(error){
  reservationStoreError=error;
  document.querySelector('#reservation-error-summary').hidden=false;
  document.querySelector('#reservation-error-summary').textContent=`Could not load reservation form data: ${error.message}`;
  document.querySelector('#submit-reservation-button').disabled=true;
  document.querySelector('#check-availability-button').disabled=true;
}
Promise.all([loadHalls(),loadReservations()]).then(([hallRecords,reservationRecords])=>{
  halls=hallRecords;reservations=reservationRecords;
  fields.hall.innerHTML='<option value="">Select a hall</option>'+halls.map(hall=>`<option value="${escapeHtml(hall.id)}">${escapeHtml(hall.name)}${hall.operationalStatus==='Active'?'':' — '+escapeHtml(hall.operationalStatus)}</option>`).join('');
}).catch(showLoadError);
document.querySelectorAll('[data-icon]').forEach(element=>{element.innerHTML=icon(element.dataset.icon);});

function selectedHall(){return halls.find(hall=>hall.id===fields.hall.value)||null;}
function renderSelectedHall(){
  const hall=selectedHall();const box=document.querySelector('#selected-hall-box');
  box.hidden=!hall;
  if(!hall){box.innerHTML='';return;}
  box.innerHTML=`<span>Hall<strong>${escapeHtml(hall.name)}</strong></span><span>Location<strong>${escapeHtml(hall.location)}</strong></span><span>Capacity<strong>${Number(hall.capacity).toLocaleString()} guests</strong></span><span>Preparation<strong>${Number(hall.preparationMinutes)} minutes</strong></span><span>Price<strong>${escapeHtml(money(hall.standardRentalPrice))}</strong></span><span>Status<strong>${escapeHtml(hall.operationalStatus)}</strong></span>`;
}
function invalidateAvailability(){availabilityResult=null;const box=document.querySelector('#availability-box');box.hidden=true;box.className='availability-box';}
function candidate(){return {hallId:fields.hall.value,eventDate:fields.date.value,startTime:fields.start.value,endTime:fields.end.value};}
function validate(){
  let valid=true;
  const name=fields.customerName.value.trim();if(!name){setError(fields.customerName,'Customer name is required.','#customer-name-error');valid=false;}else setError(fields.customerName,'','#customer-name-error');
  const phone=fields.phone.value.trim();if(!phone){setError(fields.phone,'Phone number is required.','#customer-phone-error');valid=false;}else setError(fields.phone,'','#customer-phone-error');
  if(fields.email.value.trim()&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.value.trim())){setError(fields.email,'Enter a valid email address.','#customer-email-error');valid=false;}else setError(fields.email,'','#customer-email-error');
  const hall=selectedHall();if(!hall){setError(fields.hall,'Select an existing social hall.','#hall-id-error');valid=false;}else if(hall.operationalStatus!== 'Active'){setError(fields.hall,'Only Active halls can receive new reservations.','#hall-id-error');valid=false;}else setError(fields.hall,'','#hall-id-error');
  const eventType=fields.eventType.value==='Other'?fields.customType.value.trim():fields.eventType.value;
  if(!fields.eventType.value){setError(fields.eventType,'Select an event type.','#event-type-error');valid=false;}else setError(fields.eventType,'','#event-type-error');
  if(fields.eventType.value==='Other'&&!fields.customType.value.trim()){setError(fields.customType,'Enter a custom event type.','#custom-event-type-error');valid=false;}else setError(fields.customType,'','#custom-event-type-error');
  const scheduleError=validateSameDaySchedule(fields.date.value,fields.start.value,fields.end.value);
  setError(fields.date,scheduleError&&fields.date.value?'':!fields.date.value?'Event date is required.':'','#event-date-error');
  setError(fields.start,!fields.start.value?'Start time is required.':scheduleError&&fields.start.value?'':scheduleError&&fields.start.value?'':'','#start-time-error');
  setError(fields.end,!fields.end.value?'End time is required.':scheduleError&&fields.end.value?scheduleError:'','#end-time-error');
  if(scheduleError)valid=false;
  if(!valid){document.querySelector('#reservation-error-summary').hidden=false;document.querySelector('#reservation-error-summary').textContent='Please correct the highlighted fields before checking or submitting.';form.querySelector('[aria-invalid="true"]')?.focus();}
  else document.querySelector('#reservation-error-summary').hidden=true;
  return valid;
}
async function checkAvailability(){
  invalidateAvailability();
  if(!validate())return null;
  const hall=selectedHall();
  const box=document.querySelector('#availability-box');
  box.hidden=false;
  try{
  const result=await checkReservationAvailability(candidate());
  if(!result.available){
    box.className='availability-box unavailable';
    document.querySelector('#availability-title').textContent='Hall unavailable';
    document.querySelector('#availability-message').textContent=result.message;
    availabilityResult=false;return availabilityResult;
  }
  box.className='availability-box available';
  document.querySelector('#availability-title').textContent='Hall available';
  document.querySelector('#availability-message').textContent=`${hall.name} is available from ${fields.start.value} to ${fields.end.value}. ${result.message}`;
  availabilityResult=true;return availabilityResult;
  }catch(error){
    box.className='availability-box unavailable';
    document.querySelector('#availability-title').textContent='Availability could not be checked';
    document.querySelector('#availability-message').textContent=error.message;
    availabilityResult=null;return null;
  }
}

fields.hall.addEventListener('change',()=>{renderSelectedHall();invalidateAvailability();});
form.addEventListener('input',()=>{dirty=true;});
form.addEventListener('change',()=>{dirty=true;});
fields.eventType.addEventListener('change',()=>{document.querySelector('#custom-event-wrap').hidden=fields.eventType.value!=='Other';invalidateAvailability();});
[fields.date,fields.start,fields.end].forEach(field=>field.addEventListener('change',invalidateAvailability));
[fields.customerName,fields.phone,fields.email,fields.customType,fields.notes].forEach(field=>field.addEventListener('input',()=>{if(field.getAttribute('aria-invalid')==='true')setError(field,'','');}));
document.querySelector('#check-availability-button').addEventListener('click',checkAvailability);
form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(reservationStoreError)return;
  if(saving)return;
  if(!validate())return;
  if(availabilityResult!==true&&await checkAvailability()!==true)return;
  const hall=selectedHall();
  if(!hall||hall.operationalStatus!== 'Active'){
    setError(fields.hall,'Only Active halls can receive new reservations.','#hall-id-error');
    return;
  }
  const eventType=fields.eventType.value==='Other'?fields.customType.value.trim():fields.eventType.value;
  saving=true;
  document.querySelector('#submit-reservation-button').disabled=true;
  try{
    const created=await createReservation({
      customerName:fields.customerName.value.trim(),
      customerPhone:fields.phone.value.trim(),
      customerEmail:fields.email.value.trim(),
      hallId:hall.id,
      eventName:eventType,
      eventType,
      eventDate:fields.date.value,
      startTime:fields.start.value,
      endTime:fields.end.value,
      notes:fields.notes.value.trim()
    });
    dirty=false;
    sessionStorage.setItem('shems-created-reservation-id',created.id);
    window.location.href='./reservations.html';
  }catch(error){
    saving=false;
    document.querySelector('#submit-reservation-button').disabled=false;
    document.querySelector('#reservation-error-summary').hidden=false;
    document.querySelector('#reservation-error-summary').textContent=`Could not save the reservation to the API: ${error instanceof Error?error.message:'Unknown API error.'}`;
  }
});

document.querySelector('[data-toggle-sidebar]').addEventListener('click',()=>{
  if(window.matchMedia('(max-width:650px)').matches){
    const open=document.querySelector('#sidebar').classList.toggle('mobile-open');document.querySelector('[data-close-drawer]').hidden=!open;
  }else document.querySelector('#sidebar').classList.toggle('is-collapsed');
});
document.querySelector('[data-close-drawer]').addEventListener('click',()=>{document.querySelector('#sidebar').classList.remove('mobile-open');document.querySelector('[data-close-drawer]').hidden=true;});

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const unsavedDialog = document.querySelector('#unsaved-reservation-dialog');
  if (unsavedDialog.open) unsavedDialog.close();
  document.querySelector('#sidebar').classList.remove('mobile-open');
  document.querySelector('[data-close-drawer]').hidden = true;
});

window.addEventListener('beforeunload', event => {
  if (!dirty) return;
  event.preventDefault();
  event.returnValue = '';
});

setTimeout(() => {
  const reservationCancel = document.querySelector('#cancel-reservation-button');
  reservationCancel?.addEventListener('click', event => {
    event.preventDefault();
    const formHasChanges = Array.from(form.elements).some(control => {
      if (control.type === 'checkbox' || control.type === 'radio') return control.checked;
      if (control.type === 'file') return control.files.length > 0;
      return Boolean(control.value && String(control.value).trim());
    });
    if (!formHasChanges) {
      window.location.href = './reservations.html';
      return;
    }
    document.querySelector('#unsaved-reservation-dialog').showModal();
  });
}, 0);
setTimeout(() => {
  const back = document.querySelector('#back-to-reservations-from-add');
  back?.addEventListener('click', event => {
    event.preventDefault();
    const hasChanges = Array.from(form.elements).some(control => {
      if (control.type === 'checkbox' || control.type === 'radio') return control.checked;
      if (control.type === 'file') return control.files.length > 0;
      return Boolean(control.value && String(control.value).trim());
    });
    if (!hasChanges) {
      window.location.href = './reservations.html';
      return;
    }
    document.querySelector('#unsaved-reservation-dialog').showModal();
  });
}, 0);
document.querySelectorAll('[data-unsaved-reservation]').forEach(button => button.addEventListener('click', () => {
  const dialog = document.querySelector('#unsaved-reservation-dialog');
  dialog.close();
  if (button.dataset.unsavedReservation === 'discard') {
    dirty = false;
    window.location.href = './reservations.html';
  }
}));

document.querySelectorAll('[data-nav-page]').forEach(button => button.addEventListener('click', () => {
  navigateToPage(button.dataset.navPage);
}));
