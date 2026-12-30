package tz.co.shems.settings;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tz.co.shems.settings.SettingsDtos.SettingsRequest;
import tz.co.shems.settings.SettingsDtos.SettingsResponse;

@RestController
@RequestMapping("/api/settings")
public class SettingsController {
    private final SettingsService service;

    public SettingsController(SettingsService service) {
        this.service = service;
    }

    @GetMapping
    SettingsResponse get() {
        return service.get();
    }

    @PutMapping
    SettingsResponse update(@Valid @RequestBody SettingsRequest request) {
        return service.update(request);
    }
}
