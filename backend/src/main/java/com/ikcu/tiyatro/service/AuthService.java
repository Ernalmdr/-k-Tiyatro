package com.ikcu.tiyatro.service;

import com.ikcu.tiyatro.dto.AuthDto;
import com.ikcu.tiyatro.exception.ResourceNotFoundException;
import com.ikcu.tiyatro.model.Role;
import com.ikcu.tiyatro.model.User;
import com.ikcu.tiyatro.repository.UserRepository;
import com.ikcu.tiyatro.security.CustomUserDetails;
import com.ikcu.tiyatro.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider tokenProvider;

    @Transactional
    public AuthDto.AuthResponse register(AuthDto.RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Bu e-posta adresi zaten kullanımda: " + request.getEmail());
        }

        // Kural: Normal kayıt sırasında kullanıcıya rol seçimi bırakılmaz, daima MEMBER atanır!
        User user = User.builder()
                .email(request.getEmail().trim().toLowerCase())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName().trim())
                .studentNumber(request.getStudentNumber())
                .phone(request.getPhone())
                .role(Role.MEMBER) // Asla ADMIN olamaz
                .active(true)
                .build();

        User savedUser = userRepository.save(user);
        String token = tokenProvider.generateAuthToken(savedUser);

        return AuthDto.AuthResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .user(AuthDto.UserResponse.fromEntity(savedUser))
                .build();
    }

    public AuthDto.AuthResponse login(AuthDto.LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail().trim().toLowerCase(),
                        request.getPassword()
                )
        );

        CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();
        User user = userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Kullanıcı bulunamadı."));

        String token = tokenProvider.generateAuthToken(user);

        return AuthDto.AuthResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .user(AuthDto.UserResponse.fromEntity(user))
                .build();
    }

    @Transactional(readOnly = true)
    public User getCurrentAuthenticatedUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth.getPrincipal() instanceof String) {
            throw new IllegalArgumentException("Oturum açmış kullanıcı bulunamadı.");
        }
        CustomUserDetails userDetails = (CustomUserDetails) auth.getPrincipal();
        return userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Kullanıcı profil bilgisi bulunamadı."));
    }
}
