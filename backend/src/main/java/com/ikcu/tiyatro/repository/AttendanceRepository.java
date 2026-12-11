package com.ikcu.tiyatro.repository;

import com.ikcu.tiyatro.model.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AttendanceRepository extends JpaRepository<Attendance, Long> {
    boolean existsByUserIdAndRehearsalId(Long userId, Long rehearsalId);
    Optional<Attendance> findByUserIdAndRehearsalId(Long userId, Long rehearsalId);
    List<Attendance> findByRehearsalIdOrderByScannedAtDesc(Long rehearsalId);
    List<Attendance> findByUserIdOrderByScannedAtDesc(Long userId);
    long countByRehearsalId(Long rehearsalId);
}
