package tz.co.shems.publicsite;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Set;

import tz.co.shems.reservation.ReservationDtos.ReservationResponse;

public final class PublicDtos {
    private PublicDtos() {
    }

    public record HallResponse(
        String id,
        String name,
        String location,
        String description,
        int capacity,
        BigDecimal standardRentalPrice,
        Set<String> facilities,
        String image
    ) {
        static HallResponse from(tz.co.shems.hall.HallDtos.HallResponse hall) {
            return new HallResponse(
                hall.id(),
                hall.name(),
                hall.location(),
                hall.description(),
                hall.capacity(),
                hall.standardRentalPrice(),
                Set.copyOf(hall.facilities()),
                hall.image()
            );
        }
    }

    public record WorkspaceResponse(String organization, String contactEmail, String phone) {
    }

    public record AvailabilityResponse(boolean available, String message) {
    }

    public record BookingResponse(String reservationCode, String status, LocalDate eventDate) {
        static BookingResponse from(ReservationResponse reservation) {
            return new BookingResponse(reservation.id(), reservation.status(), reservation.eventDate());
        }
    }
}
