package tz.co.shems.customer;

import java.time.Instant;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class CustomerDtos {
    private CustomerDtos() {
    }

    public record CustomerRequest(
        @NotBlank @Size(max = 160) String name,
        @NotBlank @Size(max = 40) String phone,
        @Email @Size(max = 254) String email,
        @Size(max = 1000) String notes
    ) {
    }

    public record CustomerResponse(
        Long id,
        String name,
        String phone,
        String email,
        String notes,
        Instant createdAt,
        Instant updatedAt
    ) {
        static CustomerResponse from(Customer customer) {
            return new CustomerResponse(
                customer.getId(),
                customer.getName(),
                customer.getPhone(),
                customer.getEmail(),
                customer.getNotes(),
                customer.getCreatedAt(),
                customer.getUpdatedAt()
            );
        }
    }
}
