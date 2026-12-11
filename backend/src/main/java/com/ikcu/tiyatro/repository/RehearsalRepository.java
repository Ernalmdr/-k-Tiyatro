package com.ikcu.tiyatro.repository;

import com.ikcu.tiyatro.model.Rehearsal;
import com.ikcu.tiyatro.model.RehearsalStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;

@Repository
public interface RehearsalRepository extends JpaRepository<Rehearsal, Long> {
    List<Rehearsal> findByStatus(RehearsalStatus status);
    List<Rehearsal> findByEndTimeAfterOrderByStartTimeAsc(OffsetDateTime dateTime);
    List<Rehearsal> findAllByOrderByStartTimeDesc();
}
