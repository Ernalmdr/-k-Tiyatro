package com.ikcu.tiyatro.repository;

import com.ikcu.tiyatro.model.Event;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;

@Repository
public interface EventRepository extends JpaRepository<Event, Long> {
    List<Event> findByEndTimeAfterOrderByStartTimeAsc(OffsetDateTime dateTime);
    List<Event> findAllByOrderByStartTimeDesc();
}
