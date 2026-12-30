package tz.co.shems.reservation;

import java.util.Locale;

import tz.co.shems.common.DomainException;

public enum ReservationStatus {
    PENDING,
    CONFIRMED,
    REJECTED,
    CANCELLED;

    public static ReservationStatus parse(String value) {
        if (value == null || value.isBlank()) {
            throw DomainException.badRequest("Reservation status is required.");
        }
        try {
            return ReservationStatus.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw DomainException.badRequest("Reservation status must be Pending, Confirmed, Rejected, or Cancelled.");
        }
    }

    public String displayName() {
        return name().charAt(0) + name().substring(1).toLowerCase(Locale.ROOT);
    }
}
