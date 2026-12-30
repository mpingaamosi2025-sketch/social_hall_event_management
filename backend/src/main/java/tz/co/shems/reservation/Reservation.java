package tz.co.shems.reservation;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import tz.co.shems.customer.Customer;
import tz.co.shems.hall.Hall;

@Entity
@Table(name = "reservations", uniqueConstraints = @UniqueConstraint(name = "uk_reservations_code", columnNames = "reservation_code"))
public class Reservation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "reservation_code", nullable = false, length = 32, unique = true)
    private String reservationCode;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "hall_id", nullable = false)
    private Hall hall;

    @Column(name = "event_name", nullable = false, length = 160)
    private String eventName;

    @Column(name = "event_type", nullable = false, length = 80)
    private String eventType;

    @Column(name = "event_date", nullable = false)
    private LocalDate eventDate;

    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalTime endTime;

    @Column(name = "preparation_minutes", nullable = false)
    private int preparationMinutes;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ReservationStatus status;

    @Column(length = 2000)
    private String notes;

    @Column(name = "cancellation_reason", length = 500)
    private String cancellationReason;

    @Column(name = "rejection_reason", length = 500)
    private String rejectionReason;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Reservation() {
    }

    Reservation(
        String reservationCode,
        Customer customer,
        Hall hall,
        String eventName,
        String eventType,
        LocalDate eventDate,
        LocalTime startTime,
        LocalTime endTime,
        int preparationMinutes,
        String notes
    ) {
        this.reservationCode = reservationCode;
        this.customer = customer;
        this.hall = hall;
        this.eventName = eventName;
        this.eventType = eventType;
        this.eventDate = eventDate;
        this.startTime = startTime;
        this.endTime = endTime;
        this.preparationMinutes = preparationMinutes;
        this.notes = notes;
        this.status = ReservationStatus.PENDING;
    }

    void update(
        Customer customer,
        Hall hall,
        String eventName,
        String eventType,
        LocalDate eventDate,
        LocalTime startTime,
        LocalTime endTime,
        String notes
    ) {
        this.customer = customer;
        this.hall = hall;
        this.eventName = eventName;
        this.eventType = eventType;
        this.eventDate = eventDate;
        this.startTime = startTime;
        this.endTime = endTime;
        this.notes = notes;
    }

    void setStatus(ReservationStatus status, String reason) {
        this.status = status;
        if (status == ReservationStatus.REJECTED) rejectionReason = reason;
        if (status == ReservationStatus.CANCELLED) cancellationReason = reason;
    }

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getReservationCode() { return reservationCode; }
    public Customer getCustomer() { return customer; }
    public Hall getHall() { return hall; }
    public String getEventName() { return eventName; }
    public String getEventType() { return eventType; }
    public LocalDate getEventDate() { return eventDate; }
    public LocalTime getStartTime() { return startTime; }
    public LocalTime getEndTime() { return endTime; }
    public int getPreparationMinutes() { return preparationMinutes; }
    public ReservationStatus getStatus() { return status; }
    public String getNotes() { return notes; }
    public String getCancellationReason() { return cancellationReason; }
    public String getRejectionReason() { return rejectionReason; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
