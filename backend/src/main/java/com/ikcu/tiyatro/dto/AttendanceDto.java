package com.ikcu.tiyatro.dto;

import com.ikcu.tiyatro.model.Attendance;
import com.ikcu.tiyatro.model.AttendanceStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;

public class AttendanceDto {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GenerateQrResponse {
        private String qrToken;
        private Long rehearsalId;
        private String rehearsalTitle;
        private String memberName;
        private long expiresInSeconds;
        private OffsetDateTime expiresAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ScanQrRequest {
        @NotBlank(message = "QR token bilgisi boş olamaz")
        private String qrToken;

        @NotNull(message = "Prova ID bilgisi zorunludur")
        private Long rehearsalId;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Response {
        private Long id;
        private Long userId;
        private String userName;
        private String userEmail;
        private String studentNumber;
        private Long rehearsalId;
        private String rehearsalTitle;
        private AttendanceStatus status;
        private OffsetDateTime scannedAt;
        private String scannedByName;
        private String notes;

        public static Response fromEntity(Attendance attendance) {
            return Response.builder()
                    .id(attendance.getId())
                    .userId(attendance.getUser().getId())
                    .userName(attendance.getUser().getFullName())
                    .userEmail(attendance.getUser().getEmail())
                    .studentNumber(attendance.getUser().getStudentNumber())
                    .rehearsalId(attendance.getRehearsal().getId())
                    .rehearsalTitle(attendance.getRehearsal().getTitle())
                    .status(attendance.getStatus())
                    .scannedAt(attendance.getScannedAt())
                    .scannedByName(attendance.getScannedBy() != null ? attendance.getScannedBy().getFullName() : null)
                    .notes(attendance.getNotes())
                    .build();
        }
    }
}
