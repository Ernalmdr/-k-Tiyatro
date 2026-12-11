package com.ikcu.tiyatro.service;

import com.ikcu.tiyatro.dto.AttendanceDto;
import com.ikcu.tiyatro.exception.DuplicateAttendanceException;
import com.ikcu.tiyatro.exception.InvalidQrCodeException;
import com.ikcu.tiyatro.exception.ResourceNotFoundException;
import com.ikcu.tiyatro.model.*;
import com.ikcu.tiyatro.repository.AttendanceRepository;
import com.ikcu.tiyatro.repository.RehearsalRepository;
import com.ikcu.tiyatro.repository.UserRepository;
import com.ikcu.tiyatro.security.JwtTokenProvider;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class AttendanceService {

    private final AttendanceRepository attendanceRepository;
    private final RehearsalRepository rehearsalRepository;
    private final UserRepository userRepository;
    private final AuthService authService;
    private final JwtTokenProvider tokenProvider;

    /**
     * 1. Üye için kısa süreli (90 sn), HMAC-SHA256 ile imzalı dinamik QR token'ı üretir.
     */
    @Transactional(readOnly = true)
    public AttendanceDto.GenerateQrResponse generateQrForRehearsal(Long rehearsalId) {
        User currentUser = authService.getCurrentAuthenticatedUser();
        Rehearsal rehearsal = rehearsalRepository.findById(rehearsalId)
                .orElseThrow(() -> new ResourceNotFoundException("Prova bulunamadı: " + rehearsalId));

        // Daha önce katılım sağlandı mı kontrol et
        if (attendanceRepository.existsByUserIdAndRehearsalId(currentUser.getId(), rehearsal.getId())) {
            throw new DuplicateAttendanceException("Bu prova için zaten yoklama kaydınız bulunmaktadır.");
        }

        String qrToken = tokenProvider.generateQrToken(currentUser.getId(), rehearsal.getId());
        long expirationSec = tokenProvider.getQrExpirationSeconds();

        return AttendanceDto.GenerateQrResponse.builder()
                .qrToken(qrToken)
                .rehearsalId(rehearsal.getId())
                .rehearsalTitle(rehearsal.getTitle())
                .memberName(currentUser.getFullName())
                .expiresInSeconds(expirationSec)
                .expiresAt(OffsetDateTime.now().plusSeconds(expirationSec))
                .build();
    }

    /**
     * 2. Yönetici, üyenin ekranındaki QR kodunu tarar ve backend'e gönderir.
     * Backend: İmzayı, süreyi, üye ve prova eşleşmesini, mükerrerliği kontrol eder.
     */
    @Transactional
    public AttendanceDto.Response scanAndRecordAttendance(AttendanceDto.ScanQrRequest request) {
        User admin = authService.getCurrentAuthenticatedUser();
        if (admin.getRole() != Role.ADMIN) {
            throw new IllegalArgumentException("Yalnızca yöneticiler yoklama alabilir.");
        }

        // 1. İmzayı ve son kullanma tarihini doğrula
        Claims claims;
        try {
            claims = tokenProvider.parseAndValidateQrToken(request.getQrToken());
        } catch (Exception ex) {
            log.warn("QR doğrulama reddedildi: {}", ex.getMessage());
            throw new InvalidQrCodeException("Geçersiz veya süresi dolmuş QR kodu: " + ex.getMessage());
        }

        // 2. Claim'lerden verileri çıkar
        Long memberUserId;
        Long tokenRehearsalId;
        try {
            memberUserId = Long.parseLong(claims.getSubject());
            tokenRehearsalId = claims.get("rehearsalId", Long.class);
        } catch (Exception ex) {
            throw new InvalidQrCodeException("QR kod içeriğindeki veri yapısı geçersiz.");
        }

        // 3. QR içerisindeki prova ile taranan prova uyuşuyor mu?
        if (!tokenRehearsalId.equals(request.getRehearsalId())) {
            throw new InvalidQrCodeException("QR kodundaki prova bilgisi (" + tokenRehearsalId + 
                    ") taranan prova ile (" + request.getRehearsalId() + ") eşleşmiyor!");
        }

        // 4. Üye ve prova varlığını doğrula
        User member = userRepository.findById(memberUserId)
                .orElseThrow(() -> new ResourceNotFoundException("QR koduna ait üye sistemde bulunamadı: " + memberUserId));

        if (!member.isActive()) {
            throw new InvalidQrCodeException("Bu üyenin hesabı askıya alınmıştır.");
        }

        Rehearsal rehearsal = rehearsalRepository.findById(request.getRehearsalId())
                .orElseThrow(() -> new ResourceNotFoundException("Prova bulunamadı: " + request.getRehearsalId()));

        // 5. Backend iş kuralı: Mükerrer yoklama kontrolü
        if (attendanceRepository.existsByUserIdAndRehearsalId(member.getId(), rehearsal.getId())) {
            throw new DuplicateAttendanceException("Bu üye (" + member.getFullName() + ") için bu provada zaten yoklama alınmıştır.");
        }

        // 6. Yoklama kaydını oluştur
        Attendance attendance = Attendance.builder()
                .user(member)
                .rehearsal(rehearsal)
                .scannedBy(admin)
                .scannedAt(OffsetDateTime.now())
                .status(AttendanceStatus.PRESENT)
                .notes("QR ile başarıyla doğrulandı")
                .build();

        Attendance saved = attendanceRepository.save(attendance);
        log.info("Yoklama başarıyla kaydedildi: Üye={}, Prova={}, Yönetici={}", member.getEmail(), rehearsal.getTitle(), admin.getEmail());

        return AttendanceDto.Response.fromEntity(saved);
    }

    @Transactional(readOnly = true)
    public List<AttendanceDto.Response> getAttendanceForRehearsal(Long rehearsalId) {
        return attendanceRepository.findByRehearsalIdOrderByScannedAtDesc(rehearsalId).stream()
                .map(AttendanceDto.Response::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AttendanceDto.Response> getMyAttendanceHistory() {
        User currentUser = authService.getCurrentAuthenticatedUser();
        return attendanceRepository.findByUserIdOrderByScannedAtDesc(currentUser.getId()).stream()
                .map(AttendanceDto.Response::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public boolean checkMyAttendanceForRehearsal(Long rehearsalId) {
        User currentUser = authService.getCurrentAuthenticatedUser();
        return attendanceRepository.existsByUserIdAndRehearsalId(currentUser.getId(), rehearsalId);
    }
}
