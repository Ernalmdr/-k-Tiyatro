package com.ikcu.tiyatro.dto;

import com.ikcu.tiyatro.model.Feedback;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;

public class FeedbackDto {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateRequest {
        @NotBlank(message = "Konu başlığı zorunludur")
        private String subject;

        @NotBlank(message = "Geri bildirim içeriği zorunludur")
        private String content;

        @Builder.Default
        private boolean anonymous = false;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Response {
        private Long id;
        private String subject;
        private String content;
        private boolean anonymous;
        private String userName;
        private String userEmail;
        private OffsetDateTime createdAt;

        public static Response fromEntity(Feedback feedback) {
            boolean isAnon = feedback.isAnonymous();
            return Response.builder()
                    .id(feedback.getId())
                    .subject(feedback.getSubject())
                    .content(feedback.getContent())
                    .anonymous(isAnon)
                    // Gizlilik Kuralı: Anonim geri bildirimlerde kimlik bilgisi maskelenir!
                    .userName(isAnon ? "Anonim Üye" : (feedback.getUser() != null ? feedback.getUser().getFullName() : "Bilinmeyen"))
                    .userEmail(isAnon ? null : (feedback.getUser() != null ? feedback.getUser().getEmail() : null))
                    .createdAt(feedback.getCreatedAt())
                    .build();
        }
    }
}
