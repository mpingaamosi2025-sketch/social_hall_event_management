package tz.co.shems.reservation;

import java.net.URI;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tz.co.shems.reservation.ReservationDtos.AvailabilityResponse;
import tz.co.shems.reservation.ReservationDtos.ReservationRequest;
import tz.co.shems.reservation.ReservationDtos.ReservationResponse;
import tz.co.shems.reservation.ReservationDtos.StatusRequest;

@RestController
@RequestMapping("/api")
public class ReservationController {
    private final ReservationService service;

    public ReservationController(ReservationService service) {
        this.service = service;
    }

    @GetMapping("/reservations")
    List<ReservationResponse> list(
        @RequestParam(required = false) String status,
        @RequestParam(required = false) String hallId,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to
    ) {
        return service.list(status, hallId, from, to);
    }

    @GetMapping("/reservations/{code}")
    ReservationResponse get(@PathVariable String code) {
        return service.get(code);
    }

    @PostMapping("/reservations")
    ResponseEntity<ReservationResponse> create(@Valid @RequestBody ReservationRequest request) {
        ReservationResponse reservation = service.create(request);
        return ResponseEntity.created(URI.create("/api/reservations/" + reservation.id())).body(reservation);
    }

    @PutMapping("/reservations/{code}")
    ReservationResponse update(@PathVariable String code, @Valid @RequestBody ReservationRequest request) {
        return service.update(code, request);
    }

    @PatchMapping("/reservations/{code}/status")
    ReservationResponse updateStatus(@PathVariable String code, @Valid @RequestBody StatusRequest request) {
        return service.updateStatus(code, request.status(), request.reason());
    }

    @GetMapping("/reservations/availability")
    AvailabilityResponse checkAvailability(
        @RequestParam String hallId,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) LocalTime startTime,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) LocalTime endTime,
        @RequestParam(required = false) String excludeReservationId
    ) {
        return service.checkAvailability(hallId, date, startTime, endTime, excludeReservationId);
    }

    @GetMapping("/events")
    List<ReservationResponse> events(
        @RequestParam(required = false) String status,
        @RequestParam(required = false) String hallId,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to
    ) {
        return service.list(status, hallId, from, to);
    }
}
