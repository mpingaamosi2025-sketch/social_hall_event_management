package tz.co.shems.hall;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.Set;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;

@Entity
@Table(name = "halls")
public class Hall {
    @Id
    @Column(length = 64)
    private String id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 160)
    private String location;

    @Column(nullable = false, length = 1000)
    private String description;

    @Column(nullable = false)
    private int capacity;

    @Column(name = "standard_rental_price", precision = 12, scale = 2)
    private BigDecimal standardRentalPrice;

    @Column(name = "preparation_minutes", nullable = false)
    private int preparationMinutes;

    @Enumerated(EnumType.STRING)
    @Column(name = "operational_status", nullable = false, length = 20)
    private HallStatus operationalStatus;

    @Column(columnDefinition = "MEDIUMTEXT")
    private String image;

    @Column(name = "date_added", nullable = false)
    private LocalDate dateAdded;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "hall_facilities", joinColumns = @JoinColumn(name = "hall_id"))
    @Column(name = "facility", nullable = false, length = 80)
    private Set<String> facilities = new LinkedHashSet<>();

    protected Hall() {
    }

    Hall(
        String id,
        String name,
        String location,
        String description,
        int capacity,
        BigDecimal standardRentalPrice,
        int preparationMinutes,
        HallStatus operationalStatus,
        String image,
        LocalDate dateAdded,
        Set<String> facilities
    ) {
        this.id = id;
        update(name, location, description, capacity, standardRentalPrice, preparationMinutes, operationalStatus, image, facilities);
        this.dateAdded = dateAdded;
    }

    void update(
        String name,
        String location,
        String description,
        int capacity,
        BigDecimal standardRentalPrice,
        int preparationMinutes,
        HallStatus operationalStatus,
        String image,
        Set<String> facilities
    ) {
        this.name = name;
        this.location = location;
        this.description = description;
        this.capacity = capacity;
        this.standardRentalPrice = standardRentalPrice;
        this.preparationMinutes = preparationMinutes;
        this.operationalStatus = operationalStatus;
        this.image = image;
        this.facilities = new LinkedHashSet<>(facilities);
    }

    void setOperationalStatus(HallStatus operationalStatus) {
        this.operationalStatus = operationalStatus;
    }

    public String getId() { return id; }
    public String getName() { return name; }
    public String getLocation() { return location; }
    public String getDescription() { return description; }
    public int getCapacity() { return capacity; }
    public BigDecimal getStandardRentalPrice() { return standardRentalPrice; }
    public int getPreparationMinutes() { return preparationMinutes; }
    public HallStatus getOperationalStatus() { return operationalStatus; }
    public String getImage() { return image; }
    public LocalDate getDateAdded() { return dateAdded; }
    public Set<String> getFacilities() { return facilities; }
}
