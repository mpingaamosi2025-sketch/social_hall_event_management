package tz.co.shems.reservation;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

import com.fasterxml.jackson.annotation.JsonFormat;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import tz.co.shems.customer.Customer;
import tz.co.shems.hall.Hall;

public final class ReservationDtos {
    private ReservationDtos() {
    }

    public record ReservationRequest(
        @NotBlank @Size(max = 160) String customerName,
        @NotBlank @Size(max = 40) String customerPhone,
        @Email @Size(max = 254) String customerEmail,
        @NotBlank String hallId,
        @NotBlank @Size(max = 160) String eventName,
        @NotBlank @Size(max = 80) String eventType,
        @NotNull LocalDate eventDate,
        @NotNull @JsonFormat(pattern = "HH:mm") LocalTime startTime,
        @NotNull @JsonFormat(pattern = "HH:mm") LocalTime endTime,
        @Size(max = 2000) String notes
    ) {
    }

    public record StatusRequest(
        @NotBlank String status,
        @Size(max = 500) String reason
    ) {
    }

    public record AvailabilityResponse(
        boolean available,
        String message,
        String conflictingReservationId,
        boolean pendingOverlap
    ) {
    }

    public record ReservationResponse(
        String id,
        String customerName,
        String customerPhone,
        String customerEmail,
        String hallId,
        String eventName,
        String eventType,
        LocalDate eventDate,
        @JsonFormat(pattern = "HH:mm") LocalTime startTime,
        @JsonFormat(pattern = "HH:mm") LocalTime endTime,
        int preparationMinutes,
        String status,
        String notes,
        String cancellationReason,
        String rejectionReason,
        Instant createdAt,
        Instant updatedAt
    ) {
        static ReservationResponse from(Reservation reservation) {
            Customer customer = reservation.getCustomer();
            Hall hall = reservation.getHall();
            return new ReservationResponse(
                reservation.getReservationCode(),
                customer.getName(),
                customer.getPhone(),
                customer.getEmail(),
                hall.getId(),
                reservation.getEventName(),
                reservation.getEventType(),
                reservation.getEventDate(),
                reservation.getStartTime(),
                reservation.getEndTime(),
                reservation.getPreparationMinutes(),
                reservation.getStatus().displayName(),
                reservation.getNotes(),
                reservation.getCancellationReason(),
                reservation.getRejectionReason(),
                reservation.getCreatedAt(),
                reservation.getUpdatedAt()
            );
        }
    }
}
