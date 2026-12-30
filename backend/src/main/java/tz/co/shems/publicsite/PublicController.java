package tz.co.shems.publicsite;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tz.co.shems.common.DomainException;
import tz.co.shems.hall.HallService;
import tz.co.shems.hall.HallStatus;
import tz.co.shems.reservation.ReservationDtos.AvailabilityResponse;
import tz.co.shems.reservation.ReservationDtos.ReservationRequest;
import tz.co.shems.reservation.ReservationDtos.ReservationResponse;
import tz.co.shems.reservation.ReservationService;
import tz.co.shems.settings.SettingsDtos.SettingsResponse;
import tz.co.shems.settings.SettingsService;

@RestController
@RequestMapping("/api/public")
public class PublicController {
    private final HallService halls;
    private final ReservationService reservations;
    private final SettingsService settings;

    public PublicController(HallService halls, ReservationService reservations, SettingsService settings) {
        this.halls = halls;
        this.reservations = reservations;
        this.settings = settings;
    }

    @GetMapping("/halls")
    List<PublicDtos.HallResponse> listHalls() {
        return halls.list().stream()
            .filter(hall -> HallStatus.ACTIVE.displayName().equals(hall.operationalStatus()))
            .map(PublicDtos.HallResponse::from)
            .toList();
    }

    @GetMapping("/halls/{id}")
    PublicDtos.HallResponse getHall(@PathVariable String id) {
        var hall = halls.get(id);
        if (!HallStatus.ACTIVE.displayName().equals(hall.operationalStatus())) {
            throw DomainException.notFound("Social hall was not found.");
        }
        return PublicDtos.HallResponse.from(hall);
    }

    @GetMapping("/halls/{id}/availability")
    PublicDtos.AvailabilityResponse checkAvailability(
        @PathVariable String id,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) LocalTime startTime,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.TIME) LocalTime endTime
    ) {
        AvailabilityResponse result = reservations.checkAvailability(id, date, startTime, endTime, null);
        return new PublicDtos.AvailabilityResponse(result.available(), result.message());
    }

    @PostMapping("/reservations")
    ResponseEntity<PublicDtos.BookingResponse> createReservation(@Valid @RequestBody ReservationRequest request) {
        ReservationResponse reservation = reservations.create(request);
        PublicDtos.BookingResponse response = PublicDtos.BookingResponse.from(reservation);
        return ResponseEntity.status(201).body(response);
    }

    @GetMapping("/settings")
    PublicDtos.WorkspaceResponse getWorkspace() {
        SettingsResponse values = settings.get();
        return new PublicDtos.WorkspaceResponse(values.organization(), values.contactEmail(), values.phone());
    }
}
