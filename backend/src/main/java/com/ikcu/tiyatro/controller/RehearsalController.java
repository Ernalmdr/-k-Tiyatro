package com.ikcu.tiyatro.controller;

import com.ikcu.tiyatro.dto.RehearsalDto;
import com.ikcu.tiyatro.service.RehearsalService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/rehearsals")
@RequiredArgsConstructor
public class RehearsalController {

    private final RehearsalService rehearsalService;

    @GetMapping
    public ResponseEntity<List<RehearsalDto.Response>> getAllRehearsals(
            @RequestParam(name = "upcomingOnly", defaultValue = "false") boolean upcomingOnly
    ) {
        if (upcomingOnly) {
            return ResponseEntity.ok(rehearsalService.getUpcomingRehearsals());
        }
        return ResponseEntity.ok(rehearsalService.getAllRehearsals());
    }

    @GetMapping("/{id}")
    public ResponseEntity<RehearsalDto.Response> getRehearsalById(@PathVariable Long id) {
        return ResponseEntity.ok(rehearsalService.getRehearsalById(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<RehearsalDto.Response> createRehearsal(@Valid @RequestBody RehearsalDto.CreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(rehearsalService.createRehearsal(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<RehearsalDto.Response> updateRehearsal(
            @PathVariable Long id,
            @Valid @RequestBody RehearsalDto.CreateRequest request
    ) {
        return ResponseEntity.ok(rehearsalService.updateRehearsal(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteRehearsal(@PathVariable Long id) {
        rehearsalService.deleteRehearsal(id);
        return ResponseEntity.noContent().build();
    }
}
