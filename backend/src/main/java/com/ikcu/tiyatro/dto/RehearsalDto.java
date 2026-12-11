package com.ikcu.tiyatro.dto;

import com.ikcu.tiyatro.model.Rehearsal;
import com.ikcu.tiyatro.model.RehearsalStatus;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;

public class RehearsalDto {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateRequest {
        @NotBlank(message = "Prova başlığı zorunludur")
        private String title;

        private String description;

        @NotBlank(message = "Konum zorunludur")
        private String location;

        @NotNull(message = "Başlangıç saati zorunludur")
        private OffsetDateTime startTime;

        @NotNull(message = "Bitiş saati zorunludur")
        private OffsetDateTime endTime;

        @Builder.Default
        private boolean mandatory = true;

        @Builder.Default
        private RehearsalStatus status = RehearsalStatus.SCHEDULED;

        private String notes;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Response {
        private Long id;
        private String title;
        private String description;
        private String location;
        private OffsetDateTime startTime;
        private OffsetDateTime endTime;
        private boolean mandatory;
        private RehearsalStatus status;
        private String notes;
        private Long createdById;
        private String createdByName;
        private OffsetDateTime createdAt;

        public static Response fromEntity(Rehearsal rehearsal) {
            return Response.builder()
                    .id(rehearsal.getId())
                    .title(rehearsal.getTitle())
                    .description(rehearsal.getDescription())
                    .location(rehearsal.getLocation())
                    .startTime(rehearsal.getStartTime())
                    .endTime(rehearsal.getEndTime())
                    .mandatory(rehearsal.isMandatory())
                    .status(rehearsal.getStatus())
                    .notes(rehearsal.getNotes())
                    .createdById(rehearsal.getCreatedBy() != null ? rehearsal.getCreatedBy().getId() : null)
                    .createdByName(rehearsal.getCreatedBy() != null ? rehearsal.getCreatedBy().getFullName() : null)
                    .createdAt(rehearsal.getCreatedAt())
                    .build();
        }
    }
}
