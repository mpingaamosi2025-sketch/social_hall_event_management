package tz.co.shems.staff;

import java.util.Locale;

import tz.co.shems.common.DomainException;

public enum StaffStatus {
    ACTIVE,
    INVITED,
    INACTIVE;

    public static StaffStatus parse(String value) {
        if (value == null || value.isBlank()) return INVITED;
        try {
            return StaffStatus.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw DomainException.badRequest("Staff status must be Active, Invited, or Inactive.");
        }
    }

    public String displayName() {
        return name().charAt(0) + name().substring(1).toLowerCase(Locale.ROOT);
    }
}
