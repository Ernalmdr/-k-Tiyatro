package com.ikcu.tiyatro.controller;

import com.ikcu.tiyatro.dto.AttendanceDto;
import com.ikcu.tiyatro.service.AttendanceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/attendance")
@RequiredArgsConstructor
public class AttendanceController {

    private final AttendanceService attendanceService;

    /**
     * Üye, aktif prova için imzalı ve kısa süreli QR kodu oluşturur.
     */
    @PostMapping("/generate-qr")
    public ResponseEntity<AttendanceDto.GenerateQrResponse> generateQr(@RequestParam Long rehearsalId) {
        return ResponseEntity.ok(attendanceService.generateQrForRehearsal(rehearsalId));
    }

    /**
     * Yönetici, okuttuğu QR içeriğini backend'e gönderir. Backend doğrular ve yoklama kaydı açar.
     */
    @PostMapping("/scan")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<AttendanceDto.Response> scanQr(@Valid @RequestBody AttendanceDto.ScanQrRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(attendanceService.scanAndRecordAttendance(request));
    }

    /**
     * Yönetici, bir provaya ait tüm yoklama kayıtlarını inceler.
     */
    @GetMapping("/rehearsal/{rehearsalId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<AttendanceDto.Response>> getAttendanceForRehearsal(@PathVariable Long rehearsalId) {
        return ResponseEntity.ok(attendanceService.getAttendanceForRehearsal(rehearsalId));
    }

    /**
     * Üye, kendi geçmiş yoklama kayıtlarını inceler.
     */
    @GetMapping("/my-history")
    public ResponseEntity<List<AttendanceDto.Response>> getMyAttendanceHistory() {
        return ResponseEntity.ok(attendanceService.getMyAttendanceHistory());
    }

    /**
     * Belirli bir prova için mevcut kullanıcının katılıp katılmadığını kontrol eder.
     */
    @GetMapping("/check/{rehearsalId}")
    public ResponseEntity<Boolean> checkAttendance(@PathVariable Long rehearsalId) {
        return ResponseEntity.ok(attendanceService.checkMyAttendanceForRehearsal(rehearsalId));
    }
}
