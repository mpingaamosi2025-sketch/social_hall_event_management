package tz.co.shems.report;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;
import tz.co.shems.common.DomainException;
import tz.co.shems.customer.CustomerRepository;
import tz.co.shems.hall.HallRepository;
import tz.co.shems.hall.HallStatus;
import tz.co.shems.payment.Payment;
import tz.co.shems.payment.PaymentRepository;
import tz.co.shems.report.ReportDtos.SummaryResponse;
import tz.co.shems.reservation.Reservation;
import tz.co.shems.reservation.ReservationRepository;
import tz.co.shems.reservation.ReservationStatus;

@Service
public class ReportService {
    private final ReservationRepository reservations;
    private final CustomerRepository customers;
    private final HallRepository halls;
    private final PaymentRepository payments;

    public ReportService(
        ReservationRepository reservations,
        CustomerRepository customers,
        HallRepository halls,
        PaymentRepository payments
    ) {
        this.reservations = reservations;
        this.customers = customers;
        this.halls = halls;
        this.payments = payments;
    }

    @Transactional
    public SummaryResponse summary(LocalDate from, LocalDate to) {
        if (from != null && to != null && from.isAfter(to)) {
            throw DomainException.badRequest("The start date must be on or before the end date.");
        }
        List<Reservation> matching = reservations.findAllByOrderByEventDateAscStartTimeAsc().stream()
            .filter(item -> from == null || !item.getEventDate().isBefore(from))
            .filter(item -> to == null || !item.getEventDate().isAfter(to))
            .toList();
        Map<String, Long> byStatus = new java.util.LinkedHashMap<>();
        for (ReservationStatus status : ReservationStatus.values()) {
            byStatus.put(status.displayName(), matching.stream().filter(item -> item.getStatus() == status).count());
        }
        List<String> matchingCodes = matching.stream().map(Reservation::getReservationCode).toList();
        List<Payment> matchingPayments = payments.findAllByOrderByRecordedOnDescCreatedAtDesc().stream()
            .filter(payment -> matchingCodes.contains(payment.getReservation().getReservationCode()))
            .toList();
        BigDecimal paymentTotal = matchingPayments.stream()
            .map(Payment::getAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new SummaryResponse(
            matching.size(),
            customers.count(),
            halls.count(),
            halls.findAll().stream().filter(hall -> hall.getOperationalStatus() == HallStatus.ACTIVE).count(),
            matchingPayments.size(),
            paymentTotal,
            "TZS",
            Map.copyOf(byStatus)
        );
    }
}
