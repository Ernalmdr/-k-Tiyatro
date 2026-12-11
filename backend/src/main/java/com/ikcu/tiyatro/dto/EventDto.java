package com.ikcu.tiyatro.dto;

import com.ikcu.tiyatro.model.Event;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;

public class EventDto {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateRequest {
        @NotBlank(message = "Etkinlik başlığı zorunludur")
        private String title;

        private String description;

        @NotBlank(message = "Konum zorunludur")
        private String location;

        @NotNull(message = "Başlangıç zamanı zorunludur")
        private OffsetDateTime startTime;

        @NotNull(message = "Bitiş zamanı zorunludur")
        private OffsetDateTime endTime;

        @Builder.Default
        private String eventType = "STAGE_PLAY";

        private String posterUrl;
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
        private String eventType;
        private String posterUrl;
        private Long createdById;
        private String createdByName;
        private OffsetDateTime createdAt;

        public static Response fromEntity(Event event) {
            return Response.builder()
                    .id(event.getId())
                    .title(event.getTitle())
                    .description(event.getDescription())
                    .location(event.getLocation())
                    .startTime(event.getStartTime())
                    .endTime(event.getEndTime())
                    .eventType(event.getEventType())
                    .posterUrl(event.getPosterUrl())
                    .createdById(event.getCreatedBy() != null ? event.getCreatedBy().getId() : null)
                    .createdByName(event.getCreatedBy() != null ? event.getCreatedBy().getFullName() : null)
                    .createdAt(event.getCreatedAt())
                    .build();
        }
    }
}
