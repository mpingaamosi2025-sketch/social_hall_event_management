package tz.co.shems.hall;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Set;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public final class HallDtos {
    private HallDtos() {
    }

    public record HallRequest(
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Size(max = 160) String location,
        @NotBlank @Size(max = 1000) String description,
        @Positive int capacity,
        @DecimalMin("0.00") BigDecimal standardRentalPrice,
        @PositiveOrZero int preparationMinutes,
        @Size(max = 80) Set<@NotBlank String> facilities,
        String operationalStatus,
        @Size(max = 1_500_000) String image
    ) {
    }

    public record StatusRequest(@NotBlank String operationalStatus) {
    }

    public record HallResponse(
        String id,
        String name,
        String location,
        String description,
        int capacity,
        BigDecimal standardRentalPrice,
        int preparationMinutes,
        Set<String> facilities,
        String operationalStatus,
        String image,
        LocalDate dateAdded
    ) {
        static HallResponse from(Hall hall) {
            return new HallResponse(
                hall.getId(),
                hall.getName(),
                hall.getLocation(),
                hall.getDescription(),
                hall.getCapacity(),
                hall.getStandardRentalPrice(),
                hall.getPreparationMinutes(),
                Set.copyOf(hall.getFacilities()),
                hall.getOperationalStatus().displayName(),
                hall.getImage(),
                hall.getDateAdded()
            );
        }
    }
}
