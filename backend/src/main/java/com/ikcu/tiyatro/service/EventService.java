package com.ikcu.tiyatro.service;

import com.ikcu.tiyatro.dto.EventDto;
import com.ikcu.tiyatro.exception.ResourceNotFoundException;
import com.ikcu.tiyatro.model.Event;
import com.ikcu.tiyatro.model.User;
import com.ikcu.tiyatro.repository.EventRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class EventService {

    private final EventRepository eventRepository;
    private final AuthService authService;

    @Transactional(readOnly = true)
    public List<EventDto.Response> getAllEvents() {
        return eventRepository.findAllByOrderByStartTimeDesc().stream()
                .map(EventDto.Response::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<EventDto.Response> getUpcomingEvents() {
        return eventRepository.findByEndTimeAfterOrderByStartTimeAsc(OffsetDateTime.now().minusHours(2)).stream()
                .map(EventDto.Response::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public EventDto.Response getEventById(Long id) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Etkinlik bulunamadı: " + id));
        return EventDto.Response.fromEntity(event);
    }

    @Transactional
    public EventDto.Response createEvent(EventDto.CreateRequest request) {
        User admin = authService.getCurrentAuthenticatedUser();

        Event event = Event.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .location(request.getLocation())
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .eventType(request.getEventType())
                .posterUrl(request.getPosterUrl())
                .createdBy(admin)
                .build();

        return EventDto.Response.fromEntity(eventRepository.save(event));
    }

    @Transactional
    public EventDto.Response updateEvent(Long id, EventDto.CreateRequest request) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Güncellenecek etkinlik bulunamadı: " + id));

        event.setTitle(request.getTitle());
        event.setDescription(request.getDescription());
        event.setLocation(request.getLocation());
        event.setStartTime(request.getStartTime());
        event.setEndTime(request.getEndTime());
        event.setEventType(request.getEventType());
        event.setPosterUrl(request.getPosterUrl());

        return EventDto.Response.fromEntity(eventRepository.save(event));
    }

    @Transactional
    public void deleteEvent(Long id) {
        if (!eventRepository.existsById(id)) {
            throw new ResourceNotFoundException("Silinecek etkinlik bulunamadı: " + id);
        }
        eventRepository.deleteById(id);
    }
}
