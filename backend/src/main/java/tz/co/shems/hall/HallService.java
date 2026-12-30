package tz.co.shems.hall;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;
import tz.co.shems.common.DomainException;
import tz.co.shems.hall.HallDtos.HallRequest;
import tz.co.shems.hall.HallDtos.HallResponse;

@Service
public class HallService {
    private final HallRepository halls;

    public HallService(HallRepository halls) {
        this.halls = halls;
    }

    @Transactional
    public List<HallResponse> list() {
        return halls.findAllByOrderByNameAsc().stream().map(HallResponse::from).toList();
    }

    @Transactional
    public HallResponse get(String id) {
        return HallResponse.from(require(id));
    }

    @Transactional
    public HallResponse create(HallRequest request) {
        Hall hall = new Hall(
            "hall-" + UUID.randomUUID(),
            request.name().trim(),
            request.location().trim(),
            request.description().trim(),
            request.capacity(),
            request.standardRentalPrice(),
            request.preparationMinutes(),
            HallStatus.parse(request.operationalStatus()),
            cleanImage(request.image()),
            LocalDate.now(),
            cleanFacilities(request.facilities())
        );
        return HallResponse.from(halls.save(hall));
    }

    @Transactional
    public HallResponse update(String id, HallRequest request) {
        Hall hall = require(id);
        hall.update(
            request.name().trim(),
            request.location().trim(),
            request.description().trim(),
            request.capacity(),
            request.standardRentalPrice(),
            request.preparationMinutes(),
            HallStatus.parse(request.operationalStatus()),
            cleanImage(request.image()),
            cleanFacilities(request.facilities())
        );
        return HallResponse.from(halls.save(hall));
    }

    @Transactional
    public HallResponse updateStatus(String id, String status) {
        Hall hall = require(id);
        hall.setOperationalStatus(HallStatus.parse(status));
        return HallResponse.from(halls.save(hall));
    }

    @Transactional
    public void delete(String id) {
        Hall hall = require(id);
        halls.delete(hall);
    }

    @Transactional
    public Hall requireActiveForBooking(String id) {
        Hall hall = halls.findByIdForUpdate(id)
            .orElseThrow(() -> DomainException.notFound("Social hall was not found."));
        if (hall.getOperationalStatus() != HallStatus.ACTIVE) {
            throw DomainException.conflict("Reservations can only be made for an active social hall.");
        }
        return hall;
    }

    private Hall require(String id) {
        return halls.findById(id).orElseThrow(() -> DomainException.notFound("Social hall was not found."));
    }

    private Set<String> cleanFacilities(Set<String> facilities) {
        if (facilities == null) return Set.of();
        return facilities.stream().map(String::trim).filter(value -> !value.isEmpty()).collect(java.util.stream.Collectors.toUnmodifiableSet());
    }

    private String cleanImage(String image) {
        if (image == null || image.isBlank()) return null;
        return image.trim();
    }
}
