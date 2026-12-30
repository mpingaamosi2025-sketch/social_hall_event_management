package tz.co.shems.staff;

import java.time.Instant;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class StaffDtos {
    private StaffDtos() {
    }

    public record StaffRequest(
        @NotBlank @Size(max = 160) String name,
        @NotBlank @Email @Size(max = 254) String email,
        @NotBlank @Size(max = 80) String role,
        String status
    ) {
    }

    public record StaffResponse(Long id, String name, String email, String role, String status, Instant createdAt, Instant updatedAt) {
        static StaffResponse from(StaffProfile staff) {
            return new StaffResponse(
                staff.getId(),
                staff.getName(),
                staff.getEmail(),
                staff.getRole(),
                staff.getStatus().displayName(),
                staff.getCreatedAt(),
                staff.getUpdatedAt()
            );
        }
    }
}
