package com.ikcu.tiyatro.service;

import com.ikcu.tiyatro.dto.FeedbackDto;
import com.ikcu.tiyatro.model.Feedback;
import com.ikcu.tiyatro.model.User;
import com.ikcu.tiyatro.repository.FeedbackRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class FeedbackService {

    private final FeedbackRepository feedbackRepository;
    private final AuthService authService;

    @Transactional
    public FeedbackDto.Response createFeedback(FeedbackDto.CreateRequest request) {
        User currentUser = authService.getCurrentAuthenticatedUser();

        // Kural: Anonim seçeneği işaretlenmişse, veri güvenliği için veritabanında da kullanıcı referansı null tutulur!
        Feedback feedback = Feedback.builder()
                .user(request.isAnonymous() ? null : currentUser)
                .anonymous(request.isAnonymous())
                .subject(request.getSubject().trim())
                .content(request.getContent().trim())
                .build();

        Feedback saved = feedbackRepository.save(feedback);
        return FeedbackDto.Response.fromEntity(saved);
    }

    @Transactional(readOnly = true)
    public List<FeedbackDto.Response> getAllFeedbackForAdmin() {
        return feedbackRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(FeedbackDto.Response::fromEntity)
                .toList();
    }
}
