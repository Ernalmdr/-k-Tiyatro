package com.ikcu.tiyatro.service;

import com.ikcu.tiyatro.dto.AuthDto;
import com.ikcu.tiyatro.model.Role;
import com.ikcu.tiyatro.model.User;
import com.ikcu.tiyatro.repository.UserRepository;
import com.ikcu.tiyatro.security.JwtTokenProvider;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private JwtTokenProvider tokenProvider;

    @InjectMocks
    private AuthService authService;

    @Test
    @DisplayName("Yeni kayıt olan kullanıcıya sunucu tarafından daima MEMBER rolü atanmalıdır")
    void testRegistrationEnforcesMemberRole() {
        AuthDto.RegisterRequest request = AuthDto.RegisterRequest.builder()
                .email("ahmet@ikcu.edu.tr")
                .password("SecretPass123!")
                .fullName("Ahmet Demir")
                .studentNumber("220101033")
                .phone("+90 544 333 2211")
                .build();

        when(userRepository.existsByEmail("ahmet@ikcu.edu.tr")).thenReturn(false);
        when(passwordEncoder.encode("SecretPass123!")).thenReturn("hashed_password_123");

        User savedMockUser = User.builder()
                .id(5L)
                .email("ahmet@ikcu.edu.tr")
                .passwordHash("hashed_password_123")
                .fullName("Ahmet Demir")
                .studentNumber("220101033")
                .role(Role.MEMBER) // Asla ADMIN olamaz
                .active(true)
                .build();

        when(userRepository.save(any(User.class))).thenReturn(savedMockUser);
        when(tokenProvider.generateAuthToken(any(User.class))).thenReturn("jwt_mock_token");

        AuthDto.AuthResponse response = authService.register(request);

        assertNotNull(response);
        assertEquals("jwt_mock_token", response.getToken());
        assertEquals(Role.MEMBER, response.getUser().getRole());

        // Doğrula: Veritabanına yazılan kullanıcının rolü MEMBER olmalı
        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());
        assertEquals(Role.MEMBER, userCaptor.getValue().getRole());
    }

    @Test
    @DisplayName("Aynı e-posta ile ikinci kez kayıt olunamamalıdır")
    void testDuplicateEmailRegistrationFails() {
        AuthDto.RegisterRequest request = AuthDto.RegisterRequest.builder()
                .email("zeynep@ikcu.edu.tr")
                .password("Password123!")
                .fullName("Zeynep Yılmaz")
                .build();

        when(userRepository.existsByEmail("zeynep@ikcu.edu.tr")).thenReturn(true);

        assertThrows(IllegalArgumentException.class, () -> {
            authService.register(request);
        });

        verify(userRepository, never()).save(any(User.class));
    }
}
