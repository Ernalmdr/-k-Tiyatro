package com.ikcu.tiyatro.dto;

import com.ikcu.tiyatro.model.QuizOption;
import com.ikcu.tiyatro.model.QuizQuestion;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;
import java.util.List;

public class QuizDto {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateOptionRequest {
        @NotBlank(message = "Seçenek metni boş olamaz")
        private String optionText;
        private boolean correct;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateQuestionRequest {
        @NotBlank(message = "Soru metni boş olamaz")
        private String questionText;
        private String explanation;
        @Builder.Default
        private int points = 10;
        @NotEmpty(message = "En az iki seçenek olmalıdır")
        private List<CreateOptionRequest> options;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OptionResponse {
        private Long id;
        private String optionText;
        private Boolean correct; // Adminler görebilir, üye yarışma esnasında gizlenebilir
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class QuestionResponse {
        private Long id;
        private String questionText;
        private String explanation;
        private int points;
        private List<OptionResponse> options;

        public static QuestionResponse fromEntity(QuizQuestion question, boolean includeAnswers) {
            List<OptionResponse> optionResponses = question.getOptions().stream()
                    .map(opt -> OptionResponse.builder()
                            .id(opt.getId())
                            .optionText(opt.getOptionText())
                            .correct(includeAnswers ? opt.isCorrect() : null)
                            .build())
                    .toList();

            return QuestionResponse.builder()
                    .id(question.getId())
                    .questionText(question.getQuestionText())
                    .explanation(includeAnswers ? question.getExplanation() : null)
                    .points(question.getPoints())
                    .options(optionResponses)
                    .build();
        }
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SingleAnswerSubmission {
        private Long questionId;
        private Long selectedOptionId;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class QuizSubmitRequest {
        private List<SingleAnswerSubmission> answers;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class QuizResultResponse {
        private Long attemptId;
        private int totalQuestions;
        private int correctCount;
        private int totalScore;
        private OffsetDateTime completedAt;
    }
}
