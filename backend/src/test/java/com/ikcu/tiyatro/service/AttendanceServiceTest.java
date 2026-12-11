package com.ikcu.tiyatro.service;

import com.ikcu.tiyatro.dto.AttendanceDto;
import com.ikcu.tiyatro.exception.DuplicateAttendanceException;
import com.ikcu.tiyatro.exception.InvalidQrCodeException;
import com.ikcu.tiyatro.model.*;
import com.ikcu.tiyatro.repository.AttendanceRepository;
import com.ikcu.tiyatro.repository.RehearsalRepository;
import com.ikcu.tiyatro.repository.UserRepository;
import com.ikcu.tiyatro.security.JwtTokenProvider;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.OffsetDateTime;
import java.util.Date;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AttendanceServiceTest {

    @Mock
    private AttendanceRepository attendanceRepository;
    @Mock
    private RehearsalRepository rehearsalRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private AuthService authService;
    @Mock
    private JwtTokenProvider tokenProvider;

    @InjectMocks
    private AttendanceService attendanceService;

    private User adminUser;
    private User memberUser;
    private Rehearsal rehearsal;

    @BeforeEach
    void setUp() {
        adminUser = User.builder()
                .id(1L)
                .email("admin@ikcu.edu.tr")
                .role(Role.ADMIN)
                .fullName("Admin User")
                .active(true)
                .build();

        memberUser = User.builder()
                .id(2L)
                .email("zeynep@ikcu.edu.tr")
                .role(Role.MEMBER)
                .fullName("Zeynep Yılmaz")
                .active(true)
                .build();

        rehearsal = Rehearsal.builder()
                .id(10L)
                .title("Genel Prova")
                .location("Ana Sahne")
                .startTime(OffsetDateTime.now().plusHours(1))
                .endTime(OffsetDateTime.now().plusHours(3))
                .build();
    }

    @Test
    @DisplayName("Başarılı QR okutma ve yoklama kaydı oluşturma")
    void testSuccessfulAttendanceScan() {
        when(authService.getCurrentAuthenticatedUser()).thenReturn(adminUser);

        Claims mockClaims = mock(Claims.class);
        when(mockClaims.getSubject()).thenReturn("2");
        when(mockClaims.get("rehearsalId", Long.class)).thenReturn(10L);

        when(tokenProvider.parseAndValidateQrToken("valid_qr_token")).thenReturn(mockClaims);
        when(userRepository.findById(2L)).thenReturn(Optional.of(memberUser));
        when(rehearsalRepository.findById(10L)).thenReturn(Optional.of(rehearsal));
        when(attendanceRepository.existsByUserIdAndRehearsalId(2L, 10L)).thenReturn(false);

        Attendance savedAttendance = Attendance.builder()
                .id(100L)
                .user(memberUser)
                .rehearsal(rehearsal)
                .scannedBy(adminUser)
                .scannedAt(OffsetDateTime.now())
                .status(AttendanceStatus.PRESENT)
                .build();
        when(attendanceRepository.save(any(Attendance.class))).thenReturn(savedAttendance);

        AttendanceDto.ScanQrRequest request = new AttendanceDto.ScanQrRequest("valid_qr_token", 10L);
        AttendanceDto.Response response = attendanceService.scanAndRecordAttendance(request);

        assertNotNull(response);
        assertEquals(2L, response.getUserId());
        assertEquals("Zeynep Yılmaz", response.getUserName());
        assertEquals(AttendanceStatus.PRESENT, response.getStatus());
        verify(attendanceRepository, times(1)).save(any(Attendance.class));
    }

    @Test
    @DisplayName("Aynı üyenin aynı prova için mükerrer yoklaması engellenmelidir (409)")
    void testDuplicateAttendancePrevented() {
        when(authService.getCurrentAuthenticatedUser()).thenReturn(adminUser);

        Claims mockClaims = mock(Claims.class);
        when(mockClaims.getSubject()).thenReturn("2");
        when(mockClaims.get("rehearsalId", Long.class)).thenReturn(10L);

        when(tokenProvider.parseAndValidateQrToken("qr_token")).thenReturn(mockClaims);
        when(userRepository.findById(2L)).thenReturn(Optional.of(memberUser));
        when(rehearsalRepository.findById(10L)).thenReturn(Optional.of(rehearsal));
        when(attendanceRepository.existsByUserIdAndRehearsalId(2L, 10L)).thenReturn(true);

        AttendanceDto.ScanQrRequest request = new AttendanceDto.ScanQrRequest("qr_token", 10L);

        assertThrows(DuplicateAttendanceException.class, () -> {
            attendanceService.scanAndRecordAttendance(request);
        });

        verify(attendanceRepository, never()).save(any(Attendance.class));
    }

    @Test
    @DisplayName("Farklı prova ID'si içeren QR reddedilmelidir")
    void testMismatchedRehearsalIdRejected() {
        when(authService.getCurrentAuthenticatedUser()).thenReturn(adminUser);

        Claims mockClaims = mock(Claims.class);
        when(mockClaims.getSubject()).thenReturn("2");
        when(mockClaims.get("rehearsalId", Long.class)).thenReturn(999L); // Farklı prova

        when(tokenProvider.parseAndValidateQrToken("mismatched_token")).thenReturn(mockClaims);

        AttendanceDto.ScanQrRequest request = new AttendanceDto.ScanQrRequest("mismatched_token", 10L);

        assertThrows(InvalidQrCodeException.class, () -> {
            attendanceService.scanAndRecordAttendance(request);
        });
    }
}
