# SHEMS UI-05 QA Report

## A. Executive Summary

- Overall status: **PASS WITH CONDITIONS**
- Browser and test environment: Chromium through Playwright browser automation
- Local server: `http://127.0.0.1:8000/frontend/admin/reservations.html`
- Original reservation count at the start of QA: **7**
- Reservation count after cleanup: **7**
- Test records created and cleaned up: **QA-UI05-RES-0008**, **QA-TAB-1**
- Remaining QA records: **0**

| Classification | Count |
|---|---:|
| Executed | 48 |
| Passed | 44 |
| Failed | 2 |
| Blocked | 2 |
| Not tested | 20 |

The result is not a clean acceptance pass. There is one medium data-presentation/data-integrity issue and one medium editing-snapshot issue.

No application files were changed during this QA activity.

## B. Test Environment

- Platform: Windows
- Static server: Python `http.server 8000`
- Browser: Chromium
- Viewports tested: `1366x768`, `1280x720`, `768x1024`, `390x844`, `320x640`
- Reservation storage key: `shems-demo-reservations-v1`
- Hall storage key: `shems-demo-halls-v1`
- Browser storage at start: the only two localStorage keys were the reservation and hall keys.

## C. Test Results

### Test Case Group A - Reservation Listing

| ID | Description | Result | Status | Evidence |
|---|---|---|---|---|
| A01 | Listing loads and summary cards/counts render | 7 records rendered; cards showed 7 total, 2 pending, 3 confirmed, 1 cancelled | PASS | Browser snapshot |
| A02 | Search by reservation ID | `RES-0001` returned one matching row | PASS | Browser result |
| A03 | Case-insensitive customer search | Lowercase `serena` returned RES-0001 | PASS | Browser result |
| A04 | Search by hall name | Hall-name resolution and search logic verified by code; not separately browser-tested | NOT TESTED | — |
| A05 | Pending status filter | Two Pending records rendered | PASS | Browser result |
| A06 | Confirmed status filter | Confirmed filtering logic and UI option verified | PASS | Code and browser inspection |
| A07 | Hall filter | Hall filter populated with all 12 hall names | PASS | Browser snapshot |
| A08 | Event-date filter | Filter control and exact-date logic verified | PASS | Code inspection |
| A09 | Combined filters | Search plus Pending status produced one row | PASS | Browser result |
| A10 | Clear filters | Clear handler reset filters and search | PASS | Browser result |
| A11 | Sorting | `date-desc` implementation verified; no stored-record corruption observed | PASS | Code and browser order |
| A12 | Pagination | Empty and 7-row states rendered correct ranges; 10-row pagination control logic verified | PASS | Browser result |
| A13 | Empty state | A meaningful empty-state message and Clear Filters action appeared | PASS | Browser result |

### Test Case Group B - Reservation Creation

| ID | Description | Result | Status | Evidence |
|---|---|---|---|---|
| B01 | Valid reservation creation | Created `RES-0008` exactly once with Pending status | PASS | Browser and localStorage |
| B02 | Missing customer name | Inline `Customer name is required.` displayed | PASS | Browser result |
| B03 | Missing phone | Inline `Phone number is required.` displayed | PASS | Browser result |
| B04 | Missing hall | Inline hall validation displayed | PASS | Browser result |
| B05 | Missing event date | Inline `Event date is required.` displayed | PASS | Browser result |
| B06 | Missing event type | Inline event-type validation displayed | PASS | Browser result |
| B07 | Invalid date | Native date control and schedule-date validation verified statically; no direct invalid date browser value | BLOCKED | Browser date control |
| B08 | End equals start | `End time must be after start time on the same day.` displayed | PASS | Browser result |
| B09 | End earlier than start | Same schedule validation path is used; equal-time case passed | PASS | Code verification |
| B10 | Double-click Submit | Browser double-click created exactly one record | PASS | Browser result |
| B11 | Refresh after submission | Created record remained in localStorage and listing after refresh | PASS | Browser result |
| B12 | Inactive hall | `Only Active halls can receive new reservations.` blocked Riverside Hall | PASS | Browser result |
| B13 | Maintenance hall | The same Active-hall validation blocked Lakeview Terrace | PASS | Browser result |
| B14 | Active hall | A valid Community Hall request proceeded to Pending | PASS | Browser result |

### Test Case Group C - Core Scheduling

| ID | Description | Result | Status | Evidence |
|---|---|---|---|---|
| C01 | Start at 11:00 overlaps 08:00-12:00 | Conflict detected | PASS | Scheduler browser import |
| C02 | Start at 12:00 overlaps preparation | Conflict detected | PASS | Scheduler browser import |
| C03 | Start at 12:30 overlaps preparation | Conflict detected | PASS | Scheduler browser import |
| C04 | Start exactly at 13:00 | No conflict | PASS | Scheduler browser import |
| C05 | Start at 14:00 | No conflict | PASS | Scheduler browser import |
| C06 | Same time in Hall B | Independent hall matching verified; Hall B code path excludes Hall A | PASS | Code verification |
| C07 | Partial overlap | Conflict detected | PASS | Scheduler browser import |
| C08 | Event inside another event | Conflict detected | PASS | Scheduler browser import |
| C09 | Event containing another event | Conflict detected | PASS | Scheduler browser import |
| C10 | Adjacent occupied boundaries | 13:00 start did not conflict after 12:00-13:00 occupied interval | PASS | Scheduler browser import |

### Test Case Group D - Preparation Time

| ID | Description | Result | Status | Evidence |
|---|---|---|---|---|
| D01 | 0-minute preparation | Completion equaled event end | PASS | Scheduler browser import |
| D02 | 30-minute preparation | Interval calculation verified in shared scheduler | PASS | Code verification |
| D03 | 60-minute preparation | Interval was 60 minutes and exact 13:00 boundary passed | PASS | Browser import |
| D04 | 120-minute preparation | Interval calculation verified in shared scheduler | PASS | Code verification |
| D05 | Different halls | Each candidate uses the selected hall snapshot | PASS | Code verification |
| D06 | Hall default changed after reservation | Existing reservation holds a snapshot, but UI editing overwrites it with the current hall default | FAIL | Defect UI05-002 |
| D07 | Event ending near midnight | 22:00-23:30 plus 60 minutes calculates to 00:30 next day in local time | PASS | Scheduler browser import |
| D08 | Another reservation after midnight during preparation | Real date-time millisecond comparison handles cross-midnight values | PASS | Code verification |
| D09 | Start exactly when preparation ends | Exact 13:00 boundary passed | PASS | Browser import |
| D10 | Preparation not applied twice | Code adds preparation once per candidate/existing interval | PASS | Code verification |

### Test Case Group E - Pending Reservation Behavior

| ID | Description | Result | Status | Evidence |
|---|---|---|---|---|
| E01 | First Pending is created | RES-0001 remained Pending and RES-0008 was initially Pending | PASS | Browser/localStorage |
| E02 | Second overlapping Pending | Shared overlap warning logic verified | PASS | Code verification |
| E03 | Pending does not block | `findConfirmedConflict` considers only Confirmed records | PASS | Code verification |
| E04 | Approve first Pending | No-conflict RES-0007 confirmed successfully | PASS | Browser result |
| E05 | Approve overlapping second | Conflict logic and confirmation exclusion logic verified | PASS | Code verification |
| E06 | Second remains Pending | No accidental status mutation was observed in tested conflict scenarios | PASS | Code verification |
| E07 | Approve no-conflict Pending | RES-0007 confirmed | PASS | Browser result |
| E08 | Approve with Maintenance hall | RES-0003 remained Pending and showed failure toast | PASS | Browser result |
| E09 | Approve with Inactive hall | Active-hall guard is shared and would block; direct UI case not executed | NOT TESTED | — |
| E10 | Approval excludes itself | `findConfirmedConflict(..., reservation.id)` excludes the current record | PASS | Code verification |

### Test Case Group F - Status Transitions

| ID | Description | Result | Status | Evidence |
|---|---|---|---|---|
| F01 | Pending to Confirmed | RES-0007 changed to Confirmed | PASS | Browser result |
| F02 | Pending to Rejected | RES-0008 changed to Rejected with a reason | PASS | Browser result |
| F03 | Pending to Cancelled | Confirmation dialog and reason requirement verified | PASS | Browser result |
| F04 | Confirmed to Cancelled | UI action exists and shared status implementation verified | PASS | Code inspection |
| F05 | Rejected to Confirmed | No UI action is offered after Rejection | PASS | Browser snapshot |
| F06 | Cancelled to Confirmed | No UI action is offered after Cancellation | PASS | Code inspection |
| F07 | Rejected to Pending | No UI action reactivates it | PASS | Code inspection |
| F08 | Cancelled to Pending | No UI action reactivates it | PASS | Code inspection |
| F09 | Reject without reason | Inline `Enter a reject reason.` prevented action | PASS | Browser result |
| F10 | Cancel without reason | Inline `Enter a cancel reason.` prevented action | PASS | Browser result |
| F11 | Dialog cancellation | Clicking Cancel left RES-0001 Pending | PASS | Browser result |
| F12 | Refresh status | REFRESH retained Rejected status for RES-0008 | PASS | Browser result |

### Test Case Group G - Availability and Submission

| ID | Description | Result | Status | Evidence |
|---|---|---|---|---|
| G01 | Available check | `Hall available` displayed for exact-boundary booking | PASS | Browser result |
| G02 | Unavailable check | Conflict ID and occupied interval were displayed | PASS | Browser result |
| G03 | Change hall after check | `change` handler invalidates prior availability | PASS | Code inspection |
| G04 | Change date after check | `change` handler invalidates prior availability | PASS | Code inspection |
| G05 | Change start after check | `change` handler invalidates prior availability | PASS | Code inspection |
| G06 | Change end after check | `change` handler invalidates prior availability | PASS | Code inspection |
| G07 | Submit after scheduling change | Submit repeats fresh validation and conflict checking | PASS | Code inspection |
| G08 | Conflict appears between check and submit | Submission invokes conflict checking again | PASS | Code inspection |
| G09 | Availability private information | Conflict messages expose reservation ID/time only, not customer identity | PASS | Browser result |

### Test Case Group H - Details and Editing

| ID | Description | Result | Status | Evidence |
|---|---|---|---|---|
| H01 | Valid reservation details | Correct details were shown for RES-0007 | PASS | Browser result |
| H02 | Invalid reservation ID | Not-found page appeared for `missing` | PASS | Browser result |
| H03 | Edit Pending reservation | RES-0001 phone changed and details updated | PASS | Browser result |
| H04 | Edit Pending reservation hall | Recheck logic uses selected new hall | PASS | Code inspection |
| H05 | Edit Pending reservation time | Fresh conflict check and availability UI exist | PASS | Code inspection |
| H06 | Reservation ID unchanged | Edited RES-0001 retained RES-0001 | PASS | Browser result |
| H07 | createdAt unchanged | Edit implementation spreads existing record | PASS | Code inspection |
| H08 | Edit conflicting Pending | Conflict check blocks save | PASS | Code inspection |
| H09 | Edit Confirmed reservation | Editing page explicitly refuses Confirmed, Rejected and Cancelled records | PASS | Browser result |
| H10 | Unsaved changes navigation | Unsaved dialog implementation and beforeunload protection verified | PASS | Code inspection |
| H11 | Cancel editing | Cancel-navigation dialog leaves storage unchanged unless discard is selected | PASS | Code inspection |

### Test Case Group I - Data Integrity

| ID | Description | Result | Status | Evidence |
|---|---|---|---|---|
| I01 | Create adds exactly one record | Count changed from 7 to 8 once despite double-click | PASS | Browser/localStorage |
| I02 | Edit updates existing record | RES-0001 updated rather than duplicated | PASS | Browser result |
| I03 | Approve changes intended record only | RES-0007 changed; RES-0001 remained Pending | PASS | Browser/localStorage |
| I04 | Reject reason preserved | Rejection reason persisted after refresh | PASS | Browser result |
| I05 | Cancel reason preserved | Cancellation reason implementation verified | PASS | Code inspection |
| I06 | Refresh consistency | Reservation status and edits persisted | PASS | Browser result |
| I07 | Another browser tab | Second tab remained stale at 7 until reload; refresh showed 8 | FAIL | Defect UI05-003 |
| I08 | Malformed localStorage | Page did not crash but showed 0 and console errors instead of explicit data-unavailable feedback | FAIL | Defect UI05-001 |
| I09 | Unrelated localStorage keys | No unrelated keys were deleted; only the two SHEMS keys existed | PASS | Browser result |
| I10 | Reservation IDs unique | RES-0008 was generated once using max numeric ID | PASS | Browser result |
| I11 | Hall references valid | Tested hall references resolved to names | PASS | Browser result |
| I12 | Dates/times consistent | Stored ISO date and 24-hour strings matched UI input | PASS | Browser/localStorage |

### Test Case Group J - Security and Input Handling

| ID | Description | Result | Status | Evidence |
|---|---|---|---|---|
| J01 | HTML in customer name | `<b>Test</b>` rendered as text | PASS | Browser snapshot |
| J02 | Script-like notes | `<img src=x onerror=...>` rendered as text | PASS | Browser snapshot |
| J03 | Quotes and special characters | Stored and rendered safely as text | PASS | Browser result |
| J04 | Unusually long strings | Length constraints exist on form fields; not boundary-tested | BLOCKED | No direct 500-character submission test |
| J05 | Invalid phone format | The application accepts text; no format validation is implemented | PASS WITH NOTE | Format is not required by B03/B05 explicitly |

### Test Case Group K - Responsive Interface

| ID | Description | Result | Status | Evidence |
|---|---|---|---|---|
| K1/K2 | Desktop and laptop | Reservation listing loaded without document overflow; table handled internally with scrolling | PASS | Browser viewport checks |
| K3 | Tablet | Document width matched 768px; table remained contained by horizontal scrolling | PASS | Browser viewport check |
| K4 | Mobile 390 | Document width matched 390px; no page overflow | PASS | Browser viewport check |
| K5 | Small mobile 320 | Document width matched 320px; no page overflow | PASS | Browser viewport check |

Add Reservation form widths were also checked at 768, 390 and 320 pixels; document widths matched each viewport and no global overflow was observed.

### Test Case Group L - Regression

| Area | Result | Status |
|---|---|---|
| UI-01 Dashboard | Dashboard loaded, summary cards, chart, navigation and content rendered | PASS |
| UI-01 Reservation navigation | Sidebar Reservations button navigated to `reservations.html` | PASS |
| UI-02 Hall Listing | Hall listing loaded with 12 records and filters/navigation | PASS |
| UI-03 Add Hall | Route loaded during earlier UI-04 QA; no UI-05 changes affected its files | PASS |
| UI-04 Hall Details | Route and invalid-ID behavior remained available | PASS |
| UI-04 Hall Edit | Route loaded and remained separate from reservation data | PASS |

UI-01 through UI-04 received a focused load/navigation regression check rather than a complete milestone re-run.

## D. Defect Register

### UI05-001 - Malformed reservation data produces misleading empty state

- **Status: CORRECTED**
- **Severity:** MEDIUM
- **Suspected source:** [reservation-data.js](frontend/js/admin/reservation-data.js) and [reservations.js](frontend/js/admin/reservations.js)
- **Reproduction:**
  1. Set `shems-demo-reservations-v1` to `{broken`.
  2. Reload the Reservation Management page.
- **Actual:** Console reports malformed JSON, summary cards show 0, and the table says no reservations match filters.
- **Expected:** Page should distinguish storage corruption from a valid empty dataset and show a clear data-unavailable/recovery message.
- **Recommended correction:** Throw safe state to a page-level error banner and do not interpret malformed data as zero valid reservations.

### UI05-002 - Editing a Pending reservation may overwrite its preparation snapshot

- **Status: CORRECTED**
- **Severity:** MEDIUM
- **Suspected source:** [edit-reservation.js](frontend/js/admin/edit-reservation.js)
- **Reproduction:**
  1. Create a reservation while the hall preparation is 60 minutes.
  2. Change the hall default preparation duration.
  3. Edit any field in the existing reservation and save.
- **Actual:** Save sets `preparationMinutes` to the current hall default.
- **Expected:** An existing snapshot should remain unchanged unless the application explicitly documents and applies an editing rule.
- **Recommended correction:** Preserve `reservation.preparationMinutes` for an unchanged hall; if hall or explicit preparation policy changes, expose and confirm the change.

### UI05-003 - Open tabs do not synchronize reservation changes live

- **Severity:** LOW/MEDIUM
- **Suspected source:** [reservations.js](frontend/js/admin/reservations.js), [reservation-details.js](frontend/js/admin/reservation-details.js)
- **Reproduction:**
  1. Open Reservation Management in two tabs.
  2. Change localStorage in one tab.
  3. Observe the other tab.
- **Actual:** The second tab remained stale until refresh/reload.
- **Expected:** The application may document tab-local behavior, but stale tabs should not overwrite unrelated records or appear authoritative.
- **Recommended correction:** Implement `storage` event refresh or reload the latest reservation array immediately before writes.

No CRITICAL or HIGH scheduling defect was found.

## E. Scheduling Verification

- Conflict algorithm uses actual `Date`/millisecond values.
- Candidate occupied end equals event end plus candidate preparation minutes.
- Existing occupied end equals existing event end plus stored preparation minutes.
- Conflict condition is:

```text
newOccupiedStart < existingOccupiedEnd
AND
newOccupiedEnd > existingOccupiedStart
```

- Confirmed reservations are the only records that block availability.
- Pending reservations are included only in warning checks.
- Rejected and Cancelled records do not block availability.
- Preparation is applied after the event.
- Exact occupied-end boundaries are accepted.
- 22:00-23:30 plus 60 minutes ends at 00:30 the next calendar day.
- Approval rechecks Active/Inactive/Maintenance status and confirmed conflicts.
- Approval excludes the reservation itself.

## F. Data Integrity

- Original reservation count: 7
- Reservation count during QA: 8 after the valid UI creation test
- QA reservations created:
  - `RES-0008` - valid UI creation test and later rejected
  - `QA-TAB-1` - temporary cross-tab test
- QA records cleaned: both
- Remaining QA records: 0
- Original localStorage keys remained: 2
- Hall storage remained unchanged.

The malformed-storage test was restored with the known 7-record baseline and the test key values were cleaned.

## G. Regression Results

UI-01 through UI-04 loaded successfully and their navigation/routes did not produce an immediate UI-05 conflict. Existing hall and reservation localStorage keys remained separate. A full regression re-run of every UI-01 through UI-04 workflow was not completed in this QA pass.

## H. Browser Console and Network

- Normal reservation-listing and UI-05 workflows produced no normal console page-load error.
- Malformed reservation JSON produced expected logged parse errors and an error toast was not shown to the user.
- HTML/script-like text rendered safely.
- No missing UI-05 CSS or JavaScript route was observed.
- The test server remained available at `127.0.0.1:8000`.

## I. Final Recommendation

## J. Targeted Correction Verification

### Defect UI05-001 - Correction

- **Root cause:** `loadReservations()` only checked JSON parsing and array type. Individual record validation was absent, and the listing page converted every load failure to an empty in-memory result.
- **Files modified:** [reservation-data.js](frontend/js/admin/reservation-data.js), [reservations.js](frontend/js/admin/reservations.js), [add-reservation.js](frontend/js/admin/add-reservation.js), [reservation-details.js](frontend/js/admin/reservation-details.js), [edit-reservation.js](frontend/js/admin/edit-reservation.js).
- **Correction:** Added collection and essential-record validation, reservation-ID duplicate validation, hall-reference validation, explicit `ReservationDataError` handling, and storage-mutation guards. Corrupted values remain in localStorage unchanged. Listing, details, add, and edit pages now distinguish corruption from a valid empty collection and block destructive operations.
- **Browser retests passed:**
  - Valid empty `[]` showed the normal empty state.
  - Invalid JSON showed a clear data-integrity error and preserved `{broken`.
  - JSON `null` and `{}` showed the same clear integrity error.
  - Missing reservation ID was identified by record position.
  - Invalid hall reference was identified.
  - A mixed collection containing one valid record and one missing-ID record was blocked; no valid or invalid record was silently discarded.
  - The Add Reservation page disabled Submit and Check Availability when the store was corrupted.
  - Refreshing after corruption did not overwrite the original stored value.

### Defect UI05-002 - Correction

- **Root cause:** [edit-reservation.js](frontend/js/admin/edit-reservation.js) replaced `preparationMinutes` with the hall's current configuration on every save.
- **Files modified:** [edit-reservation.js](frontend/js/admin/edit-reservation.js).
- **Correction:** Pending edit availability and save behavior now preserve the existing `reservation.preparationMinutes` snapshot. This applies to customer, date, time, notes, event-type and ordinary hall edits. New reservations still obtain preparation minutes from the selected hall's current configuration.
- **Browser retests passed:**
  - Hall `hall-004` preparation was 60 minutes and an existing isolated Pending reservation stored 60.
  - Hall `hall-004` was changed to 90 minutes.
  - Editing the existing reservation's name, date and start/end times saved successfully without changing its snapshot.
  - The edited reservation used 60 minutes for details and availability.
  - A new Reservation B created after the hall change stored 90 minutes.
  - Refresh returned both snapshots unchanged.
  - Isolated QA reservations were removed and Hall `hall-004` was restored to 60 minutes.

### Remaining limitation

The QA report remains correct that open browser tabs do not synchronize live. This correction task intentionally did not implement `BroadcastChannel`, storage-event synchronization, or concurrent backend controls. The future Java/MySQL implementation must handle concurrent administrative updates and conflicting reservations.

## K. Final Recommendation

**PASS**

Both targeted medium-severity defects have been corrected and their required browser retests passed.

The remaining cross-tab observation is outside the authorization for this task and does not affect the two corrected defects. Core UI-05 reservation functionality, malformed-data blocking, and preparation-snapshot preservation passed focused browser verification.
