package tz.co.shems.settings;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class SettingsDtos {
    private SettingsDtos() {
    }

    public record SettingsRequest(
        @NotBlank @Size(max = 160) String organization,
        @Email @Size(max = 254) String contactEmail,
        @Size(max = 40) String phone,
        @NotBlank String timezone,
        @NotNull @Min(0) Integer defaultPreparation,
        @NotNull Boolean emailNotifications,
        @NotNull Boolean reservationAlerts
    ) {
    }

    public record SettingsResponse(
        String organization,
        String contactEmail,
        String phone,
        String timezone,
        int defaultPreparation,
        boolean emailNotifications,
        boolean reservationAlerts
    ) {
    }
}
