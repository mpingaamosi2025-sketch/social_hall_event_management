package tz.co.shems.staff;

import java.util.List;
import java.util.Locale;

import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;
import tz.co.shems.common.DomainException;
import tz.co.shems.staff.StaffDtos.StaffRequest;
import tz.co.shems.staff.StaffDtos.StaffResponse;

@Service
public class StaffService {
    private final StaffRepository staff;

    public StaffService(StaffRepository staff) {
        this.staff = staff;
    }

    @Transactional
    public List<StaffResponse> list() {
        return staff.findAllByOrderByNameAsc().stream().map(StaffResponse::from).toList();
    }

    @Transactional
    public StaffResponse create(StaffRequest request) {
        String email = normalizeEmail(request.email());
        if (staff.existsByEmailIgnoreCase(email)) throw DomainException.conflict("A staff profile already uses that email address.");
        StaffProfile profile = new StaffProfile(
            request.name().trim(),
            email,
            request.role().trim(),
            StaffStatus.parse(request.status())
        );
        return StaffResponse.from(staff.save(profile));
    }

    @Transactional
    public StaffResponse update(Long id, StaffRequest request) {
        StaffProfile profile = staff.findById(id).orElseThrow(() -> DomainException.notFound("Staff profile was not found."));
        String email = normalizeEmail(request.email());
        if (staff.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw DomainException.conflict("A staff profile already uses that email address.");
        }
        profile.update(request.name().trim(), email, request.role().trim(), StaffStatus.parse(request.status()));
        return StaffResponse.from(staff.save(profile));
    }

    @Transactional
    public StaffResponse updateStatus(Long id, String status) {
        StaffProfile profile = staff.findById(id).orElseThrow(() -> DomainException.notFound("Staff profile was not found."));
        profile.update(profile.getName(), profile.getEmail(), profile.getRole(), StaffStatus.parse(status));
        return StaffResponse.from(staff.save(profile));
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
