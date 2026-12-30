package tz.co.shems.payment;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import tz.co.shems.reservation.Reservation;

public final class PaymentDtos {
    private PaymentDtos() {
    }

    public record PaymentRequest(
        @NotBlank String reservationId,
        @NotNull @DecimalMin("0.01") BigDecimal amount,
        @NotBlank @Size(max = 40) String method
    ) {
    }

    public record PaymentResponse(
        String id,
        String reservationId,
        String customerName,
        BigDecimal amount,
        String method,
        String status,
        LocalDate date,
        Instant createdAt
    ) {
        static PaymentResponse from(Payment payment) {
            Reservation reservation = payment.getReservation();
            return new PaymentResponse(
                payment.getPaymentReference(),
                reservation.getReservationCode(),
                reservation.getCustomer().getName(),
                payment.getAmount(),
                payment.getMethod(),
                payment.getStatus().charAt(0) + payment.getStatus().substring(1).toLowerCase(java.util.Locale.ROOT),
                payment.getRecordedOn(),
                payment.getCreatedAt()
            );
        }
    }
}
