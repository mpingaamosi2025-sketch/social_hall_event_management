package tz.co.shems.staff;

import java.net.URI;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tz.co.shems.staff.StaffDtos.StaffRequest;
import tz.co.shems.staff.StaffDtos.StaffResponse;

@RestController
@RequestMapping("/api/staff")
@Validated
public class StaffController {
    private final StaffService service;

    public StaffController(StaffService service) {
        this.service = service;
    }

    @GetMapping
    List<StaffResponse> list() {
        return service.list();
    }

    @PostMapping
    ResponseEntity<StaffResponse> create(@Valid @RequestBody StaffRequest request) {
        StaffResponse profile = service.create(request);
        return ResponseEntity.created(URI.create("/api/staff/" + profile.id())).body(profile);
    }

    @PutMapping("/{id}")
    StaffResponse update(@PathVariable Long id, @Valid @RequestBody StaffRequest request) {
        return service.update(id, request);
    }

    @PatchMapping("/{id}/status")
    StaffResponse updateStatus(@PathVariable Long id, @RequestParam @NotBlank String status) {
        return service.updateStatus(id, status);
    }
}
