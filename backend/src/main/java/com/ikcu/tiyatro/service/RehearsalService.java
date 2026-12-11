package com.ikcu.tiyatro.service;

import com.ikcu.tiyatro.dto.RehearsalDto;
import com.ikcu.tiyatro.exception.ResourceNotFoundException;
import com.ikcu.tiyatro.model.Rehearsal;
import com.ikcu.tiyatro.model.User;
import com.ikcu.tiyatro.repository.RehearsalRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RehearsalService {

    private final RehearsalRepository rehearsalRepository;
    private final AuthService authService;

    @Transactional(readOnly = true)
    public List<RehearsalDto.Response> getAllRehearsals() {
        return rehearsalRepository.findAllByOrderByStartTimeDesc().stream()
                .map(RehearsalDto.Response::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<RehearsalDto.Response> getUpcomingRehearsals() {
        return rehearsalRepository.findByEndTimeAfterOrderByStartTimeAsc(OffsetDateTime.now().minusHours(2)).stream()
                .map(RehearsalDto.Response::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public RehearsalDto.Response getRehearsalById(Long id) {
        Rehearsal rehearsal = rehearsalRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Prova bulunamadı: " + id));
        return RehearsalDto.Response.fromEntity(rehearsal);
    }

    @Transactional
    public RehearsalDto.Response createRehearsal(RehearsalDto.CreateRequest request) {
        User admin = authService.getCurrentAuthenticatedUser();

        Rehearsal rehearsal = Rehearsal.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .location(request.getLocation())
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .mandatory(request.isMandatory())
                .status(request.getStatus())
                .notes(request.getNotes())
                .createdBy(admin)
                .build();

        return RehearsalDto.Response.fromEntity(rehearsalRepository.save(rehearsal));
    }

    @Transactional
    public RehearsalDto.Response updateRehearsal(Long id, RehearsalDto.CreateRequest request) {
        Rehearsal rehearsal = rehearsalRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Güncellenecek prova bulunamadı: " + id));

        rehearsal.setTitle(request.getTitle());
        rehearsal.setDescription(request.getDescription());
        rehearsal.setLocation(request.getLocation());
        rehearsal.setStartTime(request.getStartTime());
        rehearsal.setEndTime(request.getEndTime());
        rehearsal.setMandatory(request.isMandatory());
        rehearsal.setStatus(request.getStatus());
        rehearsal.setNotes(request.getNotes());

        return RehearsalDto.Response.fromEntity(rehearsalRepository.save(rehearsal));
    }

    @Transactional
    public void deleteRehearsal(Long id) {
        if (!rehearsalRepository.existsById(id)) {
            throw new ResourceNotFoundException("Silinecek prova bulunamadı: " + id);
        }
        rehearsalRepository.deleteById(id);
    }
}
