package tz.co.shems.reservation;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {
    List<Reservation> findAllByOrderByEventDateAscStartTimeAsc();
    List<Reservation> findByHall_IdAndEventDate(String hallId, LocalDate eventDate);
    Optional<Reservation> findByReservationCode(String reservationCode);
}
