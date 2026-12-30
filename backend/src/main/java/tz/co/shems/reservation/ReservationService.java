package tz.co.shems.reservation;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;
import tz.co.shems.common.DomainException;
import tz.co.shems.customer.Customer;
import tz.co.shems.customer.CustomerService;
import tz.co.shems.hall.Hall;
import tz.co.shems.hall.HallService;
import tz.co.shems.reservation.ReservationDtos.AvailabilityResponse;
import tz.co.shems.reservation.ReservationDtos.ReservationRequest;
import tz.co.shems.reservation.ReservationDtos.ReservationResponse;

@Service
public class ReservationService {
    private final ReservationRepository reservations;
    private final HallService halls;
    private final CustomerService customers;

    public ReservationService(
        ReservationRepository reservations,
        HallService halls,
        CustomerService customers
    ) {
        this.reservations = reservations;
        this.halls = halls;
        this.customers = customers;
    }

    @Transactional
    public List<ReservationResponse> list(String status, String hallId, LocalDate from, LocalDate to) {
        if (from != null && to != null && from.isAfter(to)) {
            throw DomainException.badRequest("The start date must be on or before the end date.");
        }
        ReservationStatus selectedStatus = status == null || status.isBlank() ? null : ReservationStatus.parse(status);
        return reservations.findAllByOrderByEventDateAscStartTimeAsc().stream()
            .filter(item -> selectedStatus == null || item.getStatus() == selectedStatus)
            .filter(item -> hallId == null || hallId.isBlank() || item.getHall().getId().equals(hallId))
            .filter(item -> from == null || !item.getEventDate().isBefore(from))
            .filter(item -> to == null || !item.getEventDate().isAfter(to))
            .map(ReservationResponse::from)
            .toList();
    }

    @Transactional
    public ReservationResponse get(String code) {
        return ReservationResponse.from(require(code));
    }

    @Transactional
    public ReservationResponse create(ReservationRequest request) {
        validateTimes(request.eventDate(), request.startTime(), request.endTime());
        Hall hall = halls.requireActiveForBooking(request.hallId());
        Customer customer = customers.upsertFromReservation(
            request.customerName(),
            request.customerPhone(),
            request.customerEmail()
        );
        Reservation candidate = new Reservation(
            newReservationCode(),
            customer,
            hall,
            request.eventName().trim(),
            request.eventType().trim(),
            request.eventDate(),
            request.startTime(),
            request.endTime(),
            hall.getPreparationMinutes(),
            clean(request.notes())
        );
        rejectConfirmedConflict(candidate, null);
        return ReservationResponse.from(reservations.save(candidate));
    }

    @Transactional
    public ReservationResponse update(String code, ReservationRequest request) {
        Reservation existing = require(code);
        if (existing.getStatus() != ReservationStatus.PENDING) {
            throw DomainException.conflict("Only Pending reservations can be edited.");
        }
        validateTimes(request.eventDate(), request.startTime(), request.endTime());
        Hall hall = halls.requireActiveForBooking(request.hallId());
        Customer customer = customers.upsertFromReservation(
            request.customerName(),
            request.customerPhone(),
            request.customerEmail()
        );
        existing.update(
            customer,
            hall,
            request.eventName().trim(),
            request.eventType().trim(),
            request.eventDate(),
            request.startTime(),
            request.endTime(),
            clean(request.notes())
        );
        rejectConfirmedConflict(existing, existing.getReservationCode());
        return ReservationResponse.from(reservations.save(existing));
    }

    @Transactional
    public ReservationResponse updateStatus(String code, String statusValue, String reasonValue) {
        Reservation reservation = require(code);
        ReservationStatus next = ReservationStatus.parse(statusValue);
        if (reservation.getStatus() == next) return ReservationResponse.from(reservation);
        validateTransition(reservation.getStatus(), next);
        String reason = clean(reasonValue);
        if ((next == ReservationStatus.REJECTED || next == ReservationStatus.CANCELLED) && reason == null) {
            throw DomainException.badRequest("A reason is required when rejecting or cancelling a reservation.");
        }
        if (next == ReservationStatus.CONFIRMED) {
            halls.requireActiveForBooking(reservation.getHall().getId());
            rejectConfirmedConflict(reservation, reservation.getReservationCode());
        }
        reservation.setStatus(next, reason);
        return ReservationResponse.from(reservations.save(reservation));
    }

    @Transactional
    public AvailabilityResponse checkAvailability(
        String hallId,
        LocalDate date,
        LocalTime start,
        LocalTime end,
        String excludedCode
    ) {
        validateTimes(date, start, end);
        Hall hall = halls.requireActiveForBooking(hallId);
        Reservation candidate = new Reservation(
            "availability-check",
            null,
            hall,
            "Availability check",
            "Other",
            date,
            start,
            end,
            hall.getPreparationMinutes(),
            null
        );
        Reservation conflict = confirmedConflict(candidate, excludedCode);
        if (conflict != null) {
            return new AvailabilityResponse(false, "The selected time overlaps a confirmed booking or preparation interval.", conflict.getReservationCode(), false);
        }
        boolean pendingOverlap = reservations.findByHall_IdAndEventDate(hallId, date).stream()
            .filter(item -> item.getStatus() == ReservationStatus.PENDING)
            .filter(item -> !item.getReservationCode().equals(excludedCode))
            .anyMatch(item -> overlaps(candidate, item));
        String message = pendingOverlap
            ? "Available, but another pending request overlaps this time."
            : "The selected time is available.";
        return new AvailabilityResponse(true, message, null, pendingOverlap);
    }

    private void validateTimes(LocalDate date, LocalTime start, LocalTime end) {
        if (date == null || start == null || end == null) {
            throw DomainException.badRequest("An event date, start time, and end time are required.");
        }
        if (date.isBefore(LocalDate.now())) {
            throw DomainException.badRequest("Event date cannot be in the past.");
        }
        if (!end.isAfter(start)) {
            throw DomainException.badRequest("End time must be after start time on the same day.");
        }
    }

    private void validateTransition(ReservationStatus current, ReservationStatus next) {
        boolean allowed = current == ReservationStatus.PENDING
            && (next == ReservationStatus.CONFIRMED || next == ReservationStatus.REJECTED || next == ReservationStatus.CANCELLED)
            || current == ReservationStatus.CONFIRMED && next == ReservationStatus.CANCELLED;
        if (!allowed) {
            throw DomainException.conflict("That reservation status transition is not allowed.");
        }
    }

    private void rejectConfirmedConflict(Reservation candidate, String excludedCode) {
        Reservation conflict = confirmedConflict(candidate, excludedCode);
        if (conflict != null) {
            throw DomainException.conflict("The hall is not available because reservation " + conflict.getReservationCode() + " overlaps this event or its preparation time.");
        }
    }

    private Reservation confirmedConflict(Reservation candidate, String excludedCode) {
        return reservations.findByHall_IdAndEventDate(candidate.getHall().getId(), candidate.getEventDate()).stream()
            .filter(item -> item.getStatus() == ReservationStatus.CONFIRMED)
            .filter(item -> !item.getReservationCode().equals(excludedCode))
            .filter(item -> overlaps(candidate, item))
            .findFirst()
            .orElse(null);
    }

    private boolean overlaps(Reservation first, Reservation second) {
        LocalDateTime firstStart = LocalDateTime.of(first.getEventDate(), first.getStartTime());
        LocalDateTime firstOccupiedEnd = LocalDateTime.of(first.getEventDate(), first.getEndTime())
            .plusMinutes(first.getPreparationMinutes());
        LocalDateTime secondStart = LocalDateTime.of(second.getEventDate(), second.getStartTime());
        LocalDateTime secondOccupiedEnd = LocalDateTime.of(second.getEventDate(), second.getEndTime())
            .plusMinutes(second.getPreparationMinutes());
        return firstStart.isBefore(secondOccupiedEnd) && firstOccupiedEnd.isAfter(secondStart);
    }

    private Reservation require(String code) {
        return reservations.findByReservationCode(code)
            .orElseThrow(() -> DomainException.notFound("Reservation was not found."));
    }

    private String newReservationCode() {
        return "RES-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase(Locale.ROOT);
    }

    private String clean(String value) {
        if (value == null || value.isBlank()) return null;
        return value.trim();
    }
}
