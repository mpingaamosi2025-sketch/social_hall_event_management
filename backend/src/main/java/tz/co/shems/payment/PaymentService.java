package tz.co.shems.payment;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;
import tz.co.shems.common.DomainException;
import tz.co.shems.payment.PaymentDtos.PaymentRequest;
import tz.co.shems.payment.PaymentDtos.PaymentResponse;
import tz.co.shems.reservation.Reservation;
import tz.co.shems.reservation.ReservationRepository;
import tz.co.shems.reservation.ReservationStatus;

@Service
public class PaymentService {
    private final PaymentRepository payments;
    private final ReservationRepository reservations;

    public PaymentService(PaymentRepository payments, ReservationRepository reservations) {
        this.payments = payments;
        this.reservations = reservations;
    }

    @Transactional
    public List<PaymentResponse> list(LocalDate from, LocalDate to, String reservationId) {
        if (from != null && to != null && from.isAfter(to)) {
            throw DomainException.badRequest("The start date must be on or before the end date.");
        }
        List<Payment> found;
        if (from != null && to != null) found = payments.findByRecordedOnBetweenOrderByRecordedOnDesc(from, to);
        else found = payments.findAllByOrderByRecordedOnDescCreatedAtDesc();
        return found.stream()
            .filter(payment -> reservationId == null || reservationId.isBlank()
                || payment.getReservation().getReservationCode().equals(reservationId))
            .map(PaymentResponse::from)
            .toList();
    }

    @Transactional
    public PaymentResponse create(PaymentRequest request) {
        Reservation reservation = reservations.findByReservationCode(request.reservationId())
            .orElseThrow(() -> DomainException.notFound("Reservation was not found."));
        if (reservation.getStatus() == ReservationStatus.CANCELLED || reservation.getStatus() == ReservationStatus.REJECTED) {
            throw DomainException.conflict("A payment cannot be recorded for a cancelled or rejected reservation.");
        }
        String method = request.method().trim();
        Payment payment = new Payment(
            "PAY-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase(Locale.ROOT),
            reservation,
            request.amount(),
            method,
            LocalDate.now()
        );
        return PaymentResponse.from(payments.save(payment));
    }
}
