package tz.co.shems.payment;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    List<Payment> findAllByOrderByRecordedOnDescCreatedAtDesc();
    List<Payment> findByRecordedOnBetweenOrderByRecordedOnDesc(LocalDate from, LocalDate to);
    List<Payment> findByReservation_ReservationCodeOrderByRecordedOnDesc(String reservationCode);
}
