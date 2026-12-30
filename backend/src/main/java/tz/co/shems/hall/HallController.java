package tz.co.shems.hall;

import java.net.URI;
import java.util.List;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tz.co.shems.hall.HallDtos.HallRequest;
import tz.co.shems.hall.HallDtos.HallResponse;
import tz.co.shems.hall.HallDtos.StatusRequest;

@RestController
@RequestMapping("/api/halls")
public class HallController {
    private final HallService service;

    public HallController(HallService service) {
        this.service = service;
    }

    @GetMapping
    List<HallResponse> list() {
        return service.list();
    }

    @GetMapping("/{id}")
    HallResponse get(@PathVariable String id) {
        return service.get(id);
    }

    @PostMapping
    ResponseEntity<HallResponse> create(@Valid @RequestBody HallRequest request) {
        HallResponse hall = service.create(request);
        return ResponseEntity.created(URI.create("/api/halls/" + hall.id())).body(hall);
    }

    @PutMapping("/{id}")
    HallResponse update(@PathVariable String id, @Valid @RequestBody HallRequest request) {
        return service.update(id, request);
    }

    @PatchMapping("/{id}/status")
    HallResponse updateStatus(@PathVariable String id, @Valid @RequestBody StatusRequest request) {
        return service.updateStatus(id, request.operationalStatus());
    }

    @DeleteMapping("/{id}")
    ResponseEntity<Void> delete(@PathVariable String id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
