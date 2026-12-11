package com.ikcu.tiyatro.dto;

import com.ikcu.tiyatro.model.Role;
import com.ikcu.tiyatro.model.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

public class AuthDto {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RegisterRequest {
        @NotBlank(message = "E-posta adresi boş bırakılamaz")
        @Email(message = "Geçerli bir e-posta adresi giriniz")
        private String email;

        @NotBlank(message = "Şifre boş bırakılamaz")
        @Size(min = 6, message = "Şifre en az 6 karakter olmalıdır")
        private String password;

        @NotBlank(message = "Ad Soyad boş bırakılamaz")
        private String fullName;

        private String studentNumber;
        private String phone;
        // Dikkat: Role parametresi client'tan kabul EDİLMEZ. Sunucu daima MEMBER olarak atar.
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class LoginRequest {
        @NotBlank(message = "E-posta adresi boş bırakılamaz")
        @Email(message = "Geçerli bir e-posta adresi giriniz")
        private String email;

        @NotBlank(message = "Şifre boş bırakılamaz")
        private String password;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AuthResponse {
        private String token;
        @Builder.Default
        private String tokenType = "Bearer";
        private UserResponse user;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UserResponse {
        private Long id;
        private String email;
        private String fullName;
        private String studentNumber;
        private String phone;
        private Role role;
        private boolean active;

        public static UserResponse fromEntity(User user) {
            return UserResponse.builder()
                    .id(user.getId())
                    .email(user.getEmail())
                    .fullName(user.getFullName())
                    .studentNumber(user.getStudentNumber())
                    .phone(user.getPhone())
                    .role(user.getRole())
                    .active(user.isActive())
                    .build();
        }
    }
}
