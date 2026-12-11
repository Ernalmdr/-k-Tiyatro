package com.ikcu.tiyatro.dto;

import com.ikcu.tiyatro.model.EducationalMaterial;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;

public class MaterialDto {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateRequest {
        @NotBlank(message = "Materyal başlığı zorunludur")
        private String title;

        private String description;

        @NotBlank(message = "Dosya URL adresi zorunludur")
        private String fileUrl;

        @Builder.Default
        private String fileType = "PDF";

        @Builder.Default
        private String category = "ACTING";
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Response {
        private Long id;
        private String title;
        private String description;
        private String fileUrl;
        private String fileType;
        private String category;
        private Long uploadedById;
        private String uploadedByName;
        private OffsetDateTime createdAt;

        public static Response fromEntity(EducationalMaterial material) {
            return Response.builder()
                    .id(material.getId())
                    .title(material.getTitle())
                    .description(material.getDescription())
                    .fileUrl(material.getFileUrl())
                    .fileType(material.getFileType())
                    .category(material.getCategory())
                    .uploadedById(material.getUploadedBy() != null ? material.getUploadedBy().getId() : null)
                    .uploadedByName(material.getUploadedBy() != null ? material.getUploadedBy().getFullName() : null)
                    .createdAt(material.getCreatedAt())
                    .build();
        }
    }
}
