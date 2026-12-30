import { loadReservations, updateReservationStatus } from './reservation-data.js';
import { navigateToPage } from './page-navigation.js';
import { findConfirmedConflict, preparationCompletion, formatTime } from './reservation-scheduler.js';
import { loadHalls } from './hall-data.js';

const icons = {
  dashboard:'<rect x="3" y="3" width="7" height="7" rx="1"/>',
  building:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 21v-4h6v4"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  'calendar-plus':'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M17 13v6m-3-3h6"/>',
  sparkles:'<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/>',
  users:'<circle cx="10" cy="7" r="4"/><path d="M3 21v-2a7 7 0 0 1 14 0v2"/>',
  wallet:'<rect x="3" y="5" width="18" height="15" rx="2"/>',
  chart:'<path d="M3 3v18h18M8 15l4-4 3 3 6-7"/>',
  'user-group':'<circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1"/>',
  settings:'<circle cx="12" cy="12" r="3"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>'
};
function icon(name){return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]||icons.calendar}</svg>`;}
function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);}
function dateLabel(value){return new Intl.DateTimeFormat('en-TZ',{month:'short',day:'numeric',year:'numeric'}).format(new Date(`${value}T12:00:00`));}

let reservations=[];let halls=[];let reservationStoreError=null;
const params = new URLSearchParams(window.location.search);
const state={
  query:params.get('search') || '',
  status:params.get('status') || 'all',
  hall:params.get('hall') || 'all',
  date:params.get('date') || '',
  sort:params.get('sort') || 'date-desc',
  page:1
};
const elements={
  summary:document.querySelector('#reservation-summary'), search:document.querySelector('#reservation-search'),
  status:document.querySelector('#status-filter'),hall:document.querySelector('#hall-filter'),date:document.querySelector('#date-filter'),
  sort:document.querySelector('#sort-filter'),count:document.querySelector('#reservation-match-count'),
  description:document.querySelector('#reservation-result-description'),body:document.querySelector('#reservation-table-body'),
  pagination:document.querySelector('#reservation-pagination'),dialog:document.querySelector('#reservation-dialog'),
  dialogContent:document.querySelector('#reservation-dialog-content')
};

function hallName(id){return halls.find(hall=>hall.id===id)?.name||'Unknown hall';}
function statusClass(status){return status.toLowerCase();}
function showToast(message,error=false){
  const toast=document.createElement('div');toast.className=`toast${error?' error':''}`;toast.textContent=message;
  document.querySelector('#toast-region').append(toast);window.setTimeout(()=>toast.remove(),3500);
}
function renderSummary(){
  const counts=[
    ['Total Reservations',reservations.length,'blue','calendar'],
    ['Pending Requests',reservations.filter(item=>item.status==='Pending').length,'amber','calendar-plus'],
    ['Confirmed Reservations',reservations.filter(item=>item.status==='Confirmed').length,'green','calendar'],
    ['Cancelled Reservations',reservations.filter(item=>item.status==='Cancelled').length,'slate','close']
  ];
  elements.summary.innerHTML=counts.map(([label,count,tone,iconName])=>`<article class="reservation-summary-card"><span class="reservation-summary-icon ${tone}">${icon(iconName)}</span><span><span>${label}</span><strong>${count}</strong></span></article>`).join('');
}
function populateHalls(){
  elements.hall.innerHTML='<option value="all">All halls</option>'+halls.map(hall=>`<option value="${escapeHtml(hall.id)}">${escapeHtml(hall.name)}</option>`).join('');
}
function filteredReservations(){
  const query=state.query.trim().toLowerCase();
  const filtered=reservations.filter(reservation=>{
    const hall=hallName(reservation.hallId);
    const matchesQuery=!query||reservation.id.toLowerCase().includes(query)||reservation.customerName.toLowerCase().includes(query)||hall.toLowerCase().includes(query);
    return matchesQuery&&(state.status==='all'||reservation.status===state.status)&&(state.hall==='all'||reservation.hallId===state.hall)&&(state.date===''||reservation.eventDate===state.date);
  });
  return filtered.sort((a,b)=>{
    if(state.sort==='date-asc')return a.eventDate.localeCompare(b.eventDate)||a.startTime.localeCompare(b.startTime);
    if(state.sort==='customer')return a.customerName.localeCompare(b.customerName);
    if(state.sort==='created-desc')return String(b.createdAt).localeCompare(String(a.createdAt));
    return b.eventDate.localeCompare(a.eventDate)||b.startTime.localeCompare(a.startTime);
  });
}
function renderTable(filtered){
  const pageSize=10;const totalPages=Math.max(1,Math.ceil(filtered.length/pageSize));state.page=Math.min(state.page,totalPages);
  const start=(state.page-1)*pageSize;const pageItems=filtered.slice(start,start+pageSize);
  if(!pageItems.length){
    elements.body.innerHTML='<tr><td colspan="8"><div class="listing-empty table-empty"><div class="empty-inner">'+icon('calendar')+'<h3>No reservations match your filters</h3><p>Try changing or clearing the current search and filters.</p><button type="button" data-clear-reservations>Clear Filters</button></div></div></td></tr>';
  }else{
    elements.body.innerHTML=pageItems.map(reservation=>{
      const edit=reservation.status==='Pending'?`<button type="button" data-edit-reservation="${escapeHtml(reservation.id)}">Edit</button>`:'';
      const approve=reservation.status==='Pending'?`<button type="button" data-approve-reservation="${escapeHtml(reservation.id)}">Approve</button>`:'';
      const reject=reservation.status==='Pending'?`<button type="button" class="danger" data-reject-reservation="${escapeHtml(reservation.id)}">Reject</button>`:'';
      const cancel=reservation.status==='Pending'||reservation.status==='Confirmed'?`<button type="button" class="danger" data-cancel-reservation="${escapeHtml(reservation.id)}">Cancel</button>`:'';
      return `<tr><td><strong>${escapeHtml(reservation.id)}</strong></td><td>${escapeHtml(reservation.customerName)}</td><td>${escapeHtml(hallName(reservation.hallId))}</td><td>${escapeHtml(reservation.eventType)}</td><td>${escapeHtml(dateLabel(reservation.eventDate))}</td><td>${escapeHtml(reservation.startTime)}–${escapeHtml(reservation.endTime)}</td><td><span class="reservation-status ${statusClass(reservation.status)}">${escapeHtml(reservation.status)}</span></td><td><div class="reservation-actions"><button type="button" data-view-reservation="${escapeHtml(reservation.id)}">View Details</button>${edit}${approve}${reject}${cancel}</div></td></tr>`;
    }).join('');
  }
  const startCount=filtered.length?(start+1):0;const end=Math.min(start+pageSize,filtered.length);
  elements.pagination.innerHTML=`<div class="page-range">Showing ${startCount}–${end} of ${filtered.length} reservations</div><div class="page-controls"><button class="page-button" type="button" data-res-page="prev" ${state.page===1?'disabled':''}>‹</button>${Array.from({length:totalPages},(_,i)=>`<button class="page-button ${i+1===state.page?'active':''}" type="button" data-res-page="${i+1}">${i+1}</button>`).join('')}<button class="page-button" type="button" data-res-page="next" ${state.page===totalPages?'disabled':''}>›</button></div>`;
}
function render(){
  if(reservationStoreError){
    renderSummary();
    elements.count.textContent='Data unavailable';
    elements.description.textContent='Reservation data could not be loaded';
    elements.body.innerHTML=`<tr><td colspan="8"><div class="listing-empty table-empty"><div class="empty-inner">${icon('close')}<h3>Reservation data integrity error</h3><p>${escapeHtml(reservationStoreError.message)} The original stored value was preserved.</p></div></div></td></tr>`;
    elements.pagination.innerHTML='';
    return;
  }
  const filtered=filteredReservations();
  renderSummary();renderTable(filtered);
  elements.count.textContent=`${filtered.length} ${filtered.length===1?'reservation':'reservations'}`;
  elements.description.textContent=filtered.length===reservations.length?'from the API':'matching your filters';
}
function resetFilters(){
  state.query='';state.status='all';state.hall='all';state.date='';state.sort='date-desc';state.page=1;
  elements.search.value='';elements.status.value='all';elements.hall.value='all';elements.date.value='';elements.sort.value='date-desc';render();
}
function openReasonDialog(reservation,action){
  const label=action==='Reject'?'Rejection':'Cancellation';
  elements.dialogContent.innerHTML=`<div class="dialog-heading"><div class="eyebrow">${label.toUpperCase()} REASON REQUIRED</div><h2>${action} ${escapeHtml(reservation.id)}?</h2><p>${escapeHtml(reservation.customerName)} · ${escapeHtml(hallName(reservation.hallId))}</p></div><div class="reason-dialog"><label for="reason-input"><strong>${label} reason</strong></label><textarea id="reason-input" maxlength="300" placeholder="Enter a clear reason..."></textarea><div class="reason-error" id="reason-error"></div></div><div class="dialog-actions"><button type="button" data-close-reservation-dialog>Cancel</button><button class="confirm-button" type="button" data-confirm-reservation-action="${action}" data-reservation-action-id="${escapeHtml(reservation.id)}">${action} Reservation</button></div>`;
  elements.dialog.showModal();
}
function approveReservation(reservation){
  const hall=halls.find(item=>item.id===reservation.hallId);
  if(!hall||hall.operationalStatus!=='Active'){
    showToast('Approval failed: the selected hall is not Active.',true);return;
  }
  const conflict=findConfirmedConflict(reservations,reservation,reservation.id);
  if(conflict){
    elements.dialogContent.innerHTML=`<div class="dialog-heading"><div class="eyebrow">APPROVAL BLOCKED</div><h2>Scheduling conflict</h2><p>${escapeHtml(reservation.id)} cannot be confirmed.</p></div><div class="availability-box unavailable"><strong>Conflicts with ${escapeHtml(conflict.id)}</strong><p>${escapeHtml(conflict.startTime)}–${escapeHtml(conflict.endTime)} · preparation until ${formatTime(preparationCompletion(conflict)||new Date())}</p></div><div class="dialog-actions"><button type="button" data-close-reservation-dialog>Close</button></div>`;
    elements.dialog.showModal();return;
  }
  elements.dialogContent.innerHTML=`<div class="dialog-heading"><div class="eyebrow">CONFIRM APPROVAL</div><h2>Confirm ${escapeHtml(reservation.id)}?</h2><p>This reservation will block the hall schedule and cannot revert to Pending.</p></div><div class="dialog-actions"><button type="button" data-close-reservation-dialog>Cancel</button><button class="confirm-button" type="button" data-confirm-approval="${escapeHtml(reservation.id)}">Confirm Reservation</button></div>`;
  elements.dialog.showModal();
}

elements.search.value = state.query;
elements.status.value = ['all','Pending','Confirmed','Rejected','Cancelled'].includes(state.status) ? state.status : 'all';
elements.date.value = state.date;
elements.sort.value = state.sort;
Promise.all([loadHalls(),loadReservations()]).then(([hallRecords,reservationRecords])=>{
  halls=hallRecords;reservations=reservationRecords;populateHalls();
  elements.hall.value=state.hall==='all'||halls.some(hall=>hall.id===state.hall)?state.hall:'all';
  render();
}).catch(error=>{
  reservationStoreError=error;
  render();
  document.querySelector('#add-reservation-button').disabled=true;
  document.querySelector('#reservation-search').disabled=true;
  document.querySelector('#status-filter').disabled=true;
  document.querySelector('#hall-filter').disabled=true;
  document.querySelector('#date-filter').disabled=true;
  document.querySelector('#sort-filter').disabled=true;
});
const createdReservationId=sessionStorage.getItem('shems-created-reservation-id');
if(createdReservationId){
  sessionStorage.removeItem('shems-created-reservation-id');
  showToast(`${createdReservationId} was created with Pending status.`);
}
document.querySelectorAll('[data-icon]').forEach(element=>{element.innerHTML=icon(element.dataset.icon);});
elements.search.addEventListener('input',event=>{state.query=event.target.value;state.page=1;render();});
elements.status.addEventListener('change',event=>{state.status=event.target.value;state.page=1;render();});
elements.hall.addEventListener('change',event=>{state.hall=event.target.value;state.page=1;render();});
elements.date.addEventListener('change',event=>{state.date=event.target.value;state.page=1;render();});
elements.sort.addEventListener('change',event=>{state.sort=event.target.value;state.page=1;render();});
document.querySelector('#clear-reservation-filters').addEventListener('click',resetFilters);
document.querySelector('#add-reservation-button').addEventListener('click',()=>window.location.href='./add-reservation.html');

document.querySelector('[data-toggle-sidebar]').addEventListener('click',()=>{
  if(window.matchMedia('(max-width:650px)').matches){
    const open=document.querySelector('#sidebar').classList.toggle('mobile-open');document.querySelector('[data-close-drawer]').hidden=!open;
  }else document.querySelector('#sidebar').classList.toggle('is-collapsed');
});
document.querySelector('[data-close-drawer]').addEventListener('click',()=>{document.querySelector('#sidebar').classList.remove('mobile-open');document.querySelector('[data-close-drawer]').hidden=true;});
document.querySelectorAll('[data-nav-page]').forEach(button=>button.addEventListener('click',()=>{
  if (button.dataset.navPage === 'Reservations') window.scrollTo({top:0,behavior:'smooth'});
  else navigateToPage(button.dataset.navPage);
}));
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (elements.dialog.open) elements.dialog.close();
  document.querySelector('#sidebar').classList.remove('mobile-open');
  document.querySelector('[data-close-drawer]').hidden = true;
  document.querySelector('[data-toggle-sidebar]').setAttribute('aria-expanded', 'false');
});

document.addEventListener('click',async event=>{
  const clear=event.target.closest('[data-clear-reservations]');if(clear)return resetFilters();
  const view=event.target.closest('[data-view-reservation]');if(view)return window.location.href=`./reservation-details.html?id=${encodeURIComponent(view.dataset.viewReservation)}`;
  const edit=event.target.closest('[data-edit-reservation]');if(edit)return window.location.href=`./edit-reservation.html?id=${encodeURIComponent(edit.dataset.editReservation)}`;
  const approve=event.target.closest('[data-approve-reservation]');if(approve){const reservation=reservations.find(item=>item.id===approve.dataset.approveReservation);if(reservation)approveReservation(reservation);return;}
  const reject=event.target.closest('[data-reject-reservation]');if(reject){const reservation=reservations.find(item=>item.id===reject.dataset.rejectReservation);if(reservation)openReasonDialog(reservation,'Reject');return;}
  const cancel=event.target.closest('[data-cancel-reservation]');if(cancel){const reservation=reservations.find(item=>item.id===cancel.dataset.cancelReservation);if(reservation)openReasonDialog(reservation,'Cancel');return;}
  if(event.target.closest('[data-close-reservation-dialog]'))elements.dialog.close();
  const reasonAction=event.target.closest('[data-confirm-reservation-action]');
  if(reasonAction){
    const reason=document.querySelector('#reason-input').value.trim();
    if(!reason){document.querySelector('#reason-error').textContent=`Enter a ${reasonAction.dataset.confirmReservationAction.toLowerCase()} reason.`;return;}
    const reservation=reservations.find(item=>item.id===reasonAction.dataset.reservationActionId);
    if(!reservation)return;
    try{
      const updated=await updateReservationStatus(reservation.id,reasonAction.dataset.confirmReservationAction==='Reject'?'Rejected':'Cancelled',reason);
      reservations=reservations.map(item=>item.id===updated.id?updated:item);
      elements.dialog.close();render();showToast(`${updated.id} ${updated.status.toLowerCase()}.`);
    }catch(error){showToast(`Could not update reservation: ${error.message}`,true);}
  }
  const confirmApprove=event.target.closest('[data-confirm-approval]');
  if(confirmApprove){
    const reservation=reservations.find(item=>item.id===confirmApprove.dataset.confirmApproval);
    if(!reservation)return;
    try{
      const updated=await updateReservationStatus(reservation.id,'Confirmed');
      reservations=reservations.map(item=>item.id===updated.id?updated:item);
      elements.dialog.close();render();showToast(`${updated.id} confirmed.`);
    }catch(error){elements.dialog.close();showToast(`Could not confirm reservation: ${error.message}`,true);}
  }
  const pageButton=event.target.closest('[data-res-page]');
  if(pageButton){
    if(pageButton.disabled)return;
    if(pageButton.dataset.resPage==='prev')state.page-=1;
    else if(pageButton.dataset.resPage==='next')state.page+=1;
    else state.page=Number(pageButton.dataset.resPage);
    render();
  }
});
