package com.ikcu.tiyatro.controller;

import com.ikcu.tiyatro.dto.FeedbackDto;
import com.ikcu.tiyatro.service.FeedbackService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/feedback")
@RequiredArgsConstructor
public class FeedbackController {

    private final FeedbackService feedbackService;

    @PostMapping
    public ResponseEntity<FeedbackDto.Response> createFeedback(@Valid @RequestBody FeedbackDto.CreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(feedbackService.createFeedback(request));
    }

    @GetMapping("/all")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<FeedbackDto.Response>> getAllFeedback() {
        return ResponseEntity.ok(feedbackService.getAllFeedbackForAdmin());
    }
}
