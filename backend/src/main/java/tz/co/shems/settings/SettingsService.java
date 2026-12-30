package tz.co.shems.settings;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;
import tz.co.shems.common.DomainException;
import tz.co.shems.settings.SettingsDtos.SettingsRequest;
import tz.co.shems.settings.SettingsDtos.SettingsResponse;

@Service
public class SettingsService {
    private static final Map<String, String> DEFAULTS = Map.of(
        "organization", "SHEMS Social Halls",
        "contactEmail", "admin@example.com",
        "phone", "+255 700 000 000",
        "timezone", "Africa/Dar_es_Salaam",
        "defaultPreparation", "60",
        "emailNotifications", "true",
        "reservationAlerts", "true"
    );
    private static final Set<String> ALLOWED_TIMEZONES = Set.of("Africa/Dar_es_Salaam", "UTC");

    private final SystemSettingRepository settings;

    public SettingsService(SystemSettingRepository settings) {
        this.settings = settings;
    }

    @Transactional
    public SettingsResponse get() {
        Map<String, String> values = new HashMap<>(DEFAULTS);
        for (SystemSetting setting : settings.findAll()) values.put(setting.getKey(), setting.getValue());
        try {
            return new SettingsResponse(
                values.get("organization"),
                values.get("contactEmail"),
                values.get("phone"),
                values.get("timezone"),
                Integer.parseInt(values.get("defaultPreparation")),
                Boolean.parseBoolean(values.get("emailNotifications")),
                Boolean.parseBoolean(values.get("reservationAlerts"))
            );
        } catch (RuntimeException exception) {
            throw new IllegalStateException("Saved settings have an invalid value.", exception);
        }
    }

    @Transactional
    public SettingsResponse update(SettingsRequest request) {
        if (!ALLOWED_TIMEZONES.contains(request.timezone())) {
            throw DomainException.badRequest("Timezone must be Africa/Dar_es_Salaam or UTC.");
        }
        Map<String, String> values = Map.of(
            "organization", request.organization().trim(),
            "contactEmail", clean(request.contactEmail()),
            "phone", clean(request.phone()),
            "timezone", request.timezone(),
            "defaultPreparation", request.defaultPreparation().toString(),
            "emailNotifications", request.emailNotifications().toString(),
            "reservationAlerts", request.reservationAlerts().toString()
        );
        List<SystemSetting> rows = values.entrySet().stream().map(entry -> {
            SystemSetting setting = settings.findById(entry.getKey()).orElseGet(() -> new SystemSetting(entry.getKey(), entry.getValue()));
            setting.setValue(entry.getValue());
            return setting;
        }).toList();
        settings.saveAll(rows);
        return get();
    }

    private String clean(String value) {
        if (value == null || value.isBlank()) return "";
        return value.trim();
    }
}
