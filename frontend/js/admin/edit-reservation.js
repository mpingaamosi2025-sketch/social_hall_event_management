import { loadReservations, updateReservation, checkReservationAvailability } from './reservation-data.js';
import { loadHalls } from './hall-data.js';
import { validateSameDaySchedule } from './reservation-scheduler.js';
import { navigateToPage } from './page-navigation.js';

const icons={dashboard:'<rect x="3" y="3" width="7" height="7" rx="1"/>',building:'<rect x="4" y="3" width="16" height="18" rx="2"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>'};
function icon(name){return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]||icons.calendar}</svg>`;}
function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);}

const id=new URLSearchParams(window.location.search).get('id');
let reservations=[],halls=[],reservation=null,dirty=false,saving=false,destination='',reservationStoreError=null;
const form=document.querySelector('#reservation-edit-form');
const fields={customerName:document.querySelector('#customer-name'),phone:document.querySelector('#customer-phone'),email:document.querySelector('#customer-email'),hall:document.querySelector('#hall-id'),eventType:document.querySelector('#event-type'),customType:document.querySelector('#custom-event-type'),date:document.querySelector('#event-date'),start:document.querySelector('#start-time'),end:document.querySelector('#end-time'),notes:document.querySelector('#reservation-notes')};

function showToast(message,error=false){const toast=document.createElement('div');toast.className=`toast${error?' error':''}`;toast.textContent=message;document.querySelector('#toast-region').append(toast);window.setTimeout(()=>toast.remove(),3500);}
function setError(input,message,id){input.setAttribute('aria-invalid',String(Boolean(message)));if(id){const error=document.querySelector(id);if(error)error.textContent=message;}}
function renderNotFound(message='This reservation ID is missing or is not eligible for editing.'){document.querySelector('.reservations-content').innerHTML=`<section class="details-card details-empty"><div class="eyebrow">INVALID RESERVATION REFERENCE</div><h2>Cannot edit this reservation</h2><p>${escapeHtml(message)}</p><a href="./reservations.html">Back to Reservations</a></section>`;}
function candidate(){return{hallId:fields.hall.value,eventDate:fields.date.value,startTime:fields.start.value,endTime:fields.end.value,preparationMinutes:Number(reservation?.preparationMinutes||0)};}
function invalidateAvailability(){const box=document.querySelector('#availability-box');box.hidden=true;box.className='availability-box';}

function initialize(){
if(reservationStoreError){
  renderNotFound(reservationStoreError.message);
}else if(!reservation)renderNotFound();
else if(reservation.status!=='Pending')renderNotFound('Confirmed, Rejected and Cancelled reservations cannot be edited.');
else{
  fields.hall.innerHTML='<option value="">Select a hall</option>'+halls.map(hall=>`<option value="${escapeHtml(hall.id)}">${escapeHtml(hall.name)}${hall.operationalStatus==='Active'?'':' — '+escapeHtml(hall.operationalStatus)}</option>`).join('');
  fields.customerName.value=reservation.customerName||'';fields.phone.value=reservation.customerPhone||'';fields.email.value=reservation.customerEmail||'';fields.hall.value=reservation.hallId||'';fields.date.value=reservation.eventDate||'';fields.start.value=reservation.startTime||'';fields.end.value=reservation.endTime||'';fields.notes.value=reservation.notes||'';
  const types=['Wedding','Birthday','Conference','Graduation','Meeting','Religious Event'];if(types.includes(reservation.eventType))fields.eventType.value=reservation.eventType;else{fields.eventType.value='Other';fields.customType.value=reservation.eventType||'';document.querySelector('#custom-event-wrap').hidden=false;}
  document.querySelector('#back-to-reservation').href=`./reservation-details.html?id=${encodeURIComponent(reservation.id)}`;
}
}
Promise.all([loadHalls(),loadReservations()]).then(([hallRecords,reservationRecords])=>{
  halls=hallRecords;reservations=reservationRecords;reservation=reservations.find(item=>item.id===id)||null;initialize();
}).catch(error=>{reservationStoreError=error;initialize();});

document.querySelectorAll('[data-icon]').forEach(element=>{element.innerHTML=icon(element.dataset.icon);});

function validate(){
  let valid=true;
  if(!fields.customerName.value.trim()){setError(fields.customerName,'Customer name is required.','#customer-name-error');valid=false;}else setError(fields.customerName,'','#customer-name-error');
  if(!fields.phone.value.trim()){setError(fields.phone,'Phone number is required.','#customer-phone-error');valid=false;}else setError(fields.phone,'','#customer-phone-error');
  if(fields.email.value.trim()&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.value.trim())){setError(fields.email,'Enter a valid email address.','#customer-email-error');valid=false;}else setError(fields.email,'','#customer-email-error');
  const hall=halls.find(item=>item.id===fields.hall.value);if(!hall){setError(fields.hall,'Select an existing social hall.','#hall-id-error');valid=false;}else if(hall.operationalStatus!== 'Active'){setError(fields.hall,'Only Active halls can receive reservations.','#hall-id-error');valid=false;}else setError(fields.hall,'','#hall-id-error');
  if(!fields.eventType.value){setError(fields.eventType,'Select an event type.','#event-type-error');valid=false;}else setError(fields.eventType,'','#event-type-error');
  if(fields.eventType.value==='Other'&&!fields.customType.value.trim()){setError(fields.customType,'Enter a custom event type.','#custom-event-type-error');valid=false;}else setError(fields.customType,'','#custom-event-type-error');
  const scheduleError=validateSameDaySchedule(fields.date.value,fields.start.value,fields.end.value);
  setError(fields.date,!fields.date.value?'Event date is required.':'','#event-date-error');
  setError(fields.start,!fields.start.value?'Start time is required.':scheduleError&&fields.start.value?scheduleError:'','#start-time-error');
  setError(fields.end,!fields.end.value?'End time is required.':scheduleError&&fields.end.value?scheduleError:'','#end-time-error');
  if(scheduleError)valid=false;
  if(!valid){document.querySelector('#reservation-error-summary').hidden=false;document.querySelector('#reservation-error-summary').textContent='Please correct the highlighted fields before saving.';}else document.querySelector('#reservation-error-summary').hidden=true;
  return valid;
}
async function checkAvailability(){
  if(!validate())return false;
  const box=document.querySelector('#availability-box');box.hidden=false;
  try{
    const result=await checkReservationAvailability({...candidate(),excludeReservationId:reservation.id});
    box.className=`availability-box ${result.available?'available':'unavailable'}`;
    document.querySelector('#availability-title').textContent=result.available?'Hall available':'Hall unavailable';
    document.querySelector('#availability-message').textContent=result.message;
    return result.available;
  }catch(error){
    box.className='availability-box unavailable';document.querySelector('#availability-title').textContent='Availability could not be checked';document.querySelector('#availability-message').textContent=error.message;return false;
  }
}

form?.addEventListener('input',()=>{dirty=true;invalidateAvailability();});
form?.addEventListener('change',()=>{dirty=true;invalidateAvailability();if(fields.eventType.value==='Other')document.querySelector('#custom-event-wrap').hidden=false;else document.querySelector('#custom-event-wrap').hidden=true;});
document.querySelector('#check-availability-button')?.addEventListener('click',()=>{checkAvailability();});
form?.addEventListener('submit',async event=>{
  event.preventDefault();if(reservationStoreError||saving||!reservation||reservation.status!=='Pending')return;if(!validate())return;if(!await checkAvailability())return;
  saving=true;document.querySelector('#save-reservation-button').disabled=true;
  const hall=halls.find(item=>item.id===fields.hall.value);const eventType=fields.eventType.value==='Other'?fields.customType.value.trim():fields.eventType.value;
  const updated={customerName:fields.customerName.value.trim(),customerPhone:fields.phone.value.trim(),customerEmail:fields.email.value.trim(),hallId:hall.id,eventName:eventType,eventType,eventDate:fields.date.value,startTime:fields.start.value,endTime:fields.end.value,notes:fields.notes.value.trim()};
  try{await updateReservation(reservation.id,updated);dirty=false;window.location.href=`./reservation-details.html?id=${encodeURIComponent(reservation.id)}&updated=1`;}catch(error){saving=false;document.querySelector('#save-reservation-button').disabled=false;document.querySelector('#reservation-error-summary').hidden=false;document.querySelector('#reservation-error-summary').textContent=`Could not save the reservation: ${error instanceof Error?error.message:'Unknown API error.'}`;}
});

function confirmNavigation(url){if(!dirty){window.location.href=url;return;}destination=url;document.querySelector('#unsaved-reservation-dialog').showModal();}
document.querySelector('#cancel-edit-reservation')?.addEventListener('click',()=>confirmNavigation(`./reservation-details.html?id=${encodeURIComponent(reservation?.id||'')}`));
document.querySelector('#back-to-reservation')?.addEventListener('click',event=>{event.preventDefault();confirmNavigation(event.currentTarget.href);});
document.querySelectorAll('[data-unsaved]').forEach(button=>button.addEventListener('click',()=>{const dialog=document.querySelector('#unsaved-reservation-dialog');dialog.close();if(button.dataset.unsaved==='discard'){dirty=false;window.location.href=destination;}}));
window.addEventListener('beforeunload',event=>{if(!dirty)return;event.preventDefault();event.returnValue='';});
document.querySelector('[data-toggle-sidebar]').addEventListener('click',()=>{if(window.matchMedia('(max-width:650px)').matches){const open=document.querySelector('#sidebar').classList.toggle('mobile-open');document.querySelector('[data-close-drawer]').hidden=!open;}else document.querySelector('#sidebar').classList.toggle('is-collapsed');});

document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const dialog = document.querySelector('#unsaved-reservation-dialog');
  if (dialog.open) dialog.close();
  document.querySelector('#sidebar').classList.remove('mobile-open');
  document.querySelector('[data-close-drawer]').hidden = true;
});

document.querySelectorAll('[data-nav-page]').forEach(button => button.addEventListener('click', () => {
  navigateToPage(button.dataset.navPage);
}));
