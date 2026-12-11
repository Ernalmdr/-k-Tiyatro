package com.ikcu.tiyatro.security;

import com.ikcu.tiyatro.model.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;

@Slf4j
@Component
public class JwtTokenProvider {

    @Value("${app.jwt.secret:IkcuTiyatroTopluluguSecretKeyForJwtSigningMustBeVeryLongAndSecure2026}")
    private String jwtSecret;

    @Value("${app.jwt.expiration-ms:86400000}")
    private long jwtExpirationMs;

    @Value("${app.jwt.qr-expiration-seconds:90}")
    private long qrExpirationSeconds;

    private SecretKey key;

    @PostConstruct
    public void init() {
        byte[] keyBytes = jwtSecret.getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < 32) {
            // Pad or use a safe length for HMAC-SHA256
            String padded = String.format("%-32s", jwtSecret).replace(' ', '0');
            keyBytes = padded.getBytes(StandardCharsets.UTF_8);
        }
        this.key = Keys.hmacShaKeyFor(keyBytes);
    }

    // -------------------------------------------------------------
    // KULLANICI OTURUM TOKEN'I (AUTH JWT)
    // -------------------------------------------------------------
    public String generateAuthToken(User user) {
        Instant now = Instant.now();
        Instant expiry = now.plusMillis(jwtExpirationMs);

        return Jwts.builder()
                .subject(user.getEmail())
                .id(UUID.randomUUID().toString())
                .claim("userId", user.getId())
                .claim("role", user.getRole().name())
                .claim("fullName", user.getFullName())
                .claim("type", "AUTH_SESSION")
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiry))
                .signWith(key)
                .compact();
    }

    public String getEmailFromAuthToken(String token) {
        Claims claims = parseClaims(token);
        return claims != null ? claims.getSubject() : null;
    }

    public boolean validateAuthToken(String token) {
        try {
            Claims claims = parseClaims(token);
            if (claims == null) return false;
            String type = claims.get("type", String.class);
            return "AUTH_SESSION".equals(type);
        } catch (Exception ex) {
            log.warn("Geçersiz veya süresi dolmuş oturum JWT: {}", ex.getMessage());
            return false;
        }
    }

    // -------------------------------------------------------------
    // GÜVENLİ VE İMZALI YOKLAMA QR KODU TOKEN'I
    // -------------------------------------------------------------
    public String generateQrToken(Long userId, Long rehearsalId) {
        Instant now = Instant.now();
        Instant expiry = now.plusSeconds(qrExpirationSeconds);

        return Jwts.builder()
                .subject(userId.toString())
                .id(UUID.randomUUID().toString())
                .claim("rehearsalId", rehearsalId)
                .claim("type", "ATTENDANCE_QR")
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiry))
                .signWith(key)
                .compact();
    }

    public Claims parseAndValidateQrToken(String token) {
        try {
            Claims claims = parseClaims(token);
            if (claims == null) {
                throw new IllegalArgumentException("QR token ayrıştırılamadı.");
            }

            String type = claims.get("type", String.class);
            if (!"ATTENDANCE_QR".equals(type)) {
                throw new IllegalArgumentException("Geçersiz QR token tipi.");
            }

            if (claims.getExpiration().before(new Date())) {
                throw new IllegalArgumentException("QR kodunun geçerlilik süresi dolmuştur. Lütfen yeni kod oluşturun.");
            }

            return claims;
        } catch (JwtException ex) {
            log.warn("QR token imza veya doğrulama hatası: {}", ex.getMessage());
            throw new IllegalArgumentException("QR kod imzası geçersiz veya tahrif edilmiş: " + ex.getMessage());
        }
    }

    public long getQrExpirationSeconds() {
        return qrExpirationSeconds;
    }

    private Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
