import { loadReservations, updateReservationStatus } from './reservation-data.js';
import { loadHalls } from './hall-data.js';
import { findConfirmedConflict, preparationCompletion, formatTime } from './reservation-scheduler.js';
import { navigateToPage } from './page-navigation.js';

const icons={dashboard:'<rect x="3" y="3" width="7" height="7" rx="1"/>',building:'<rect x="4" y="3" width="16" height="18" rx="2"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>'};
function icon(name){return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]||icons.calendar}</svg>`;}
function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);}
function dateLabel(value){return value?new Intl.DateTimeFormat('en-TZ',{month:'long',day:'numeric',year:'numeric'}).format(new Date(`${value}T12:00:00`)):'Not recorded';}
function timestampLabel(value){if(!value)return 'Not recorded';const date=new Date(value);return Number.isNaN(date.getTime())?'Not recorded':new Intl.DateTimeFormat('en-TZ',{dateStyle:'medium',timeStyle:'short'}).format(date);}

let reservations=[],halls=[],reservation=null,reservationStoreError=null;
const id=new URLSearchParams(window.location.search).get('id');
const content=document.querySelector('#reservation-details-content');
const dialog=document.querySelector('#reservation-details-dialog');
const dialogContent=document.querySelector('#reservation-details-dialog-content');

function showToast(message,error=false){const toast=document.createElement('div');toast.className=`toast${error?' error':''}`;toast.textContent=message;document.querySelector('#toast-region').append(toast);window.setTimeout(()=>toast.remove(),3500);}
function hall(){return halls.find(item=>item.id===reservation?.hallId)||null;}
function closeDialog(){if(dialog.open)dialog.close();}
function openReason(action){
  dialogContent.innerHTML=`<div class="dialog-heading"><div class="eyebrow">${action.toUpperCase()} REASON REQUIRED</div><h2>${action} ${escapeHtml(reservation.id)}?</h2><p>Reservation history will be preserved.</p></div><div class="reason-dialog"><textarea id="details-reason" maxlength="300" placeholder="Enter a clear reason..."></textarea><div class="reason-error" id="details-reason-error"></div></div><div class="dialog-actions"><button type="button" data-close-details-dialog>Cancel</button><button class="confirm-button" type="button" data-confirm-details-action="${action}">${action} Reservation</button></div>`;
  dialog.showModal();
}
function approve(){
  const selectedHall=hall();
  if(!selectedHall||selectedHall.operationalStatus!== 'Active'){
    showToast('Approval failed: the selected hall is not Active.',true);return;
  }
  const conflict=findConfirmedConflict(reservations,reservation,reservation.id);
  if(conflict){
    dialogContent.innerHTML=`<div class="dialog-heading"><div class="eyebrow">APPROVAL BLOCKED</div><h2>Scheduling conflict</h2></div><div class="availability-box unavailable"><strong>Conflicts with ${escapeHtml(conflict.id)}</strong><p>${escapeHtml(conflict.startTime)}–${escapeHtml(conflict.endTime)} · preparation until ${formatTime(preparationCompletion(conflict)||new Date())}</p></div><div class="dialog-actions"><button type="button" data-close-details-dialog>Close</button></div>`;dialog.showModal();return;
  }
  dialogContent.innerHTML=`<div class="dialog-heading"><div class="eyebrow">CONFIRM APPROVAL</div><h2>Confirm ${escapeHtml(reservation.id)}?</h2><p>Confirmed reservations block the hall schedule.</p></div><div class="dialog-actions"><button type="button" data-close-details-dialog>Cancel</button><button class="confirm-button" type="button" data-confirm-approval>Confirm Reservation</button></div>`;dialog.showModal();
}
function render(){
  if(reservationStoreError){
    content.innerHTML=`<section class="details-card details-empty"><div class="eyebrow">RESERVATION DATA INTEGRITY ERROR</div><h2>Cannot load reservation details</h2><p>${escapeHtml(reservationStoreError.message)} The original stored data was preserved.</p><a href="./reservations.html">Back to Reservations</a></section>`;
    return;
  }
  if(!reservation){
    content.innerHTML='<section class="details-card details-empty"><div class="eyebrow">INVALID RESERVATION REFERENCE</div><h2>Reservation not found</h2><p>The reservation ID is missing or does not exist in the API.</p><a href="./reservations.html">Back to Reservations</a></section>';return;
  }
  const selectedHall=hall();const completion=preparationCompletion(reservation);
  const actions=[];
  if(reservation.status==='Pending')actions.push('<button class="primary" type="button" id="approve-reservation">Approve</button>','<button type="button" id="edit-reservation">Edit Reservation</button>','<button type="button" id="reject-reservation">Reject</button>','<button class="danger" type="button" id="cancel-reservation">Cancel</button>');
  if(reservation.status==='Confirmed')actions.push('<button class="danger" type="button" id="cancel-reservation">Cancel Reservation</button>');
  content.innerHTML=`<div class="reservations-heading"><div><a class="back-link" href="./reservations.html">← Back to Reservations</a><div class="eyebrow">RESERVATION RECORD</div><h2>${escapeHtml(reservation.id)}</h2><p><span class="reservation-status ${reservation.status.toLowerCase()}">${escapeHtml(reservation.status)}</span></p></div></div><div class="reservation-details-layout"><section class="reservation-details-card"><section><h3>Customer</h3><div class="reservation-detail-grid"><span>Customer name<strong>${escapeHtml(reservation.customerName)}</strong></span><span>Phone<strong>${escapeHtml(reservation.customerPhone)}</strong></span><span>Email<strong>${escapeHtml(reservation.customerEmail||'Not provided')}</strong></span></div></section><section><h3>Event</h3><div class="reservation-detail-grid"><span>Event type<strong>${escapeHtml(reservation.eventType)}</strong></span><span>Hall<strong>${escapeHtml(selectedHall?.name||'Unknown hall')}</strong></span><span>Hall location<strong>${escapeHtml(selectedHall?.location||'Unknown location')}</strong></span><span>Event date<strong>${escapeHtml(dateLabel(reservation.eventDate))}</strong></span><span>Start–End<strong>${escapeHtml(reservation.startTime)}–${escapeHtml(reservation.endTime)}</strong></span><span>Preparation duration<strong>${Number(reservation.preparationMinutes)} minutes</strong></span><span>Preparation completion<strong>${completion?formatTime(completion):'Not available'}</strong></span></div></section><section><h3>Notes and History</h3><div class="reservation-detail-grid"><span>Notes<strong>${escapeHtml(reservation.notes||'No notes')}</strong></span><span>Created<strong>${escapeHtml(timestampLabel(reservation.createdAt))}</strong></span><span>Last updated<strong>${escapeHtml(timestampLabel(reservation.updatedAt))}</strong></span><span>Rejection reason<strong>${escapeHtml(reservation.rejectionReason||'None')}</strong></span><span>Cancellation reason<strong>${escapeHtml(reservation.cancellationReason||'None')}</strong></span></div></section></section><aside class="reservation-details-card reservation-actions-panel"><section><h3>Actions</h3>${actions.join('')}</section></aside></div>`;
  document.querySelector('#approve-reservation')?.addEventListener('click',approve);
  document.querySelector('#edit-reservation')?.addEventListener('click',()=>window.location.href=`./edit-reservation.html?id=${encodeURIComponent(reservation.id)}`);
  document.querySelector('#reject-reservation')?.addEventListener('click',()=>openReason('Reject'));
  document.querySelector('#cancel-reservation')?.addEventListener('click',()=>openReason('Cancel'));
}

document.querySelectorAll('[data-icon]').forEach(element=>{element.innerHTML=icon(element.dataset.icon);});
Promise.all([loadHalls(),loadReservations()]).then(([hallRecords,reservationRecords])=>{
  halls=hallRecords;reservations=reservationRecords;reservation=reservations.find(item=>item.id===id)||null;render();
}).catch(error=>{reservationStoreError=error;render();});
document.querySelector('[data-toggle-sidebar]').addEventListener('click',()=>{if(window.matchMedia('(max-width:650px)').matches){const open=document.querySelector('#sidebar').classList.toggle('mobile-open');document.querySelector('[data-close-drawer]').hidden=!open;}else document.querySelector('#sidebar').classList.toggle('is-collapsed');});
document.querySelector('[data-close-drawer]').addEventListener('click',()=>document.querySelector('#sidebar').classList.remove('mobile-open'));
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (dialog.open) dialog.close();
  document.querySelector('#sidebar').classList.remove('mobile-open');
  document.querySelector('[data-close-drawer]').hidden = true;
});

document.querySelectorAll('[data-nav-page]').forEach(button => button.addEventListener('click', () => {
  navigateToPage(button.dataset.navPage);
}));
document.addEventListener('click',async event=>{
  if(event.target.closest('[data-close-details-dialog]'))closeDialog();
  const reasonAction=event.target.closest('[data-confirm-details-action]');
  if(reasonAction){
    const reason=document.querySelector('#details-reason').value.trim();
    if(!reason){document.querySelector('#details-reason-error').textContent=`Enter a ${reasonAction.dataset.confirmDetailsAction.toLowerCase()} reason.`;return;}
    const action=reasonAction.dataset.confirmDetailsAction;
    try{
      reservation=await updateReservationStatus(reservation.id,action==='Reject'?'Rejected':'Cancelled',reason);
      closeDialog();render();showToast(`${reservation.id} ${reservation.status.toLowerCase()}.`);
    }catch(error){showToast(`Could not update reservation: ${error.message}`,true);}
  }
  const approveButton=event.target.closest('[data-confirm-approval]');
  if(approveButton){
    const selectedHall=hall();
    if(!selectedHall||selectedHall.operationalStatus!== 'Active'||findConfirmedConflict(reservations,reservation,reservation.id)){closeDialog();showToast('Approval failed because the hall status or schedule changed.',true);return;}
    try{
      reservation=await updateReservationStatus(reservation.id,'Confirmed');
      closeDialog();render();showToast(`${reservation.id} confirmed.`);
    }catch(error){closeDialog();showToast(`Could not confirm reservation: ${error.message}`,true);}
  }
});
