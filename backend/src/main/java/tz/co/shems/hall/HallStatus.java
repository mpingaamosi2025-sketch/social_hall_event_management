package tz.co.shems.hall;

import java.util.Locale;

import tz.co.shems.common.DomainException;

public enum HallStatus {
    ACTIVE,
    MAINTENANCE,
    INACTIVE;

    public static HallStatus parse(String value) {
        if (value == null || value.isBlank()) return ACTIVE;
        try {
            return HallStatus.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw DomainException.badRequest("Hall status must be Active, Maintenance, or Inactive.");
        }
    }

    public String displayName() {
        return name().charAt(0) + name().substring(1).toLowerCase(Locale.ROOT);
    }
}
