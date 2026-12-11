package com.ikcu.tiyatro.service;

import com.ikcu.tiyatro.dto.QuizDto;
import com.ikcu.tiyatro.exception.ResourceNotFoundException;
import com.ikcu.tiyatro.model.*;
import com.ikcu.tiyatro.repository.QuizAttemptRepository;
import com.ikcu.tiyatro.repository.QuizQuestionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class QuizService {

    private final QuizQuestionRepository quizQuestionRepository;
    private final QuizAttemptRepository quizAttemptRepository;
    private final AuthService authService;

    @Transactional(readOnly = true)
    public List<QuizDto.QuestionResponse> getQuestionsForMember() {
        User user = authService.getCurrentAuthenticatedUser();
        boolean isAdmin = user.getRole() == Role.ADMIN;
        return quizQuestionRepository.findAllByOrderByIdAsc().stream()
                .map(q -> QuizDto.QuestionResponse.fromEntity(q, isAdmin))
                .toList();
    }

    @Transactional
    public QuizDto.QuestionResponse createQuestion(QuizDto.CreateQuestionRequest request) {
        User admin = authService.getCurrentAuthenticatedUser();

        QuizQuestion question = QuizQuestion.builder()
                .questionText(request.getQuestionText())
                .explanation(request.getExplanation())
                .points(request.getPoints() <= 0 ? 10 : request.getPoints())
                .createdBy(admin)
                .options(new ArrayList<>())
                .build();

        for (QuizDto.CreateOptionRequest optReq : request.getOptions()) {
            QuizOption option = QuizOption.builder()
                    .question(question)
                    .optionText(optReq.getOptionText())
                    .correct(optReq.isCorrect())
                    .build();
            question.getOptions().add(option);
        }

        QuizQuestion saved = quizQuestionRepository.save(question);
        return QuizDto.QuestionResponse.fromEntity(saved, true);
    }

    @Transactional
    public QuizDto.QuizResultResponse submitQuiz(QuizDto.QuizSubmitRequest request) {
        User user = authService.getCurrentAuthenticatedUser();
        List<QuizQuestion> allQuestions = quizQuestionRepository.findAll();

        Map<Long, QuizQuestion> questionMap = allQuestions.stream()
                .collect(Collectors.toMap(QuizQuestion::getId, q -> q));

        int correctCount = 0;
        int totalScore = 0;

        if (request.getAnswers() != null) {
            for (QuizDto.SingleAnswerSubmission ans : request.getAnswers()) {
                QuizQuestion q = questionMap.get(ans.getQuestionId());
                if (q != null && ans.getSelectedOptionId() != null) {
                    boolean isCorrect = q.getOptions().stream()
                            .anyMatch(opt -> opt.getId().equals(ans.getSelectedOptionId()) && opt.isCorrect());
                    if (isCorrect) {
                        correctCount++;
                        totalScore += q.getPoints();
                    }
                }
            }
        }

        QuizAttempt attempt = QuizAttempt.builder()
                .user(user)
                .score(totalScore)
                .totalQuestions(allQuestions.size())
                .correctCount(correctCount)
                .completedAt(OffsetDateTime.now())
                .build();

        QuizAttempt savedAttempt = quizAttemptRepository.save(attempt);

        return QuizDto.QuizResultResponse.builder()
                .attemptId(savedAttempt.getId())
                .totalQuestions(allQuestions.size())
                .correctCount(correctCount)
                .totalScore(totalScore)
                .completedAt(savedAttempt.getCompletedAt())
                .build();
    }

    @Transactional
    public void deleteQuestion(Long id) {
        if (!quizQuestionRepository.existsById(id)) {
            throw new ResourceNotFoundException("Silinecek soru bulunamadı: " + id);
        }
        quizQuestionRepository.deleteById(id);
    }
}
