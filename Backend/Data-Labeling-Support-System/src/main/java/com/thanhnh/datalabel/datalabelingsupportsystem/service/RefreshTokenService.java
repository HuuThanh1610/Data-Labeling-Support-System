package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.RefreshToken;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.RefreshTokenRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class RefreshTokenService {

    private final RefreshTokenRepository repo;
    private final PasswordEncoder encoder;

    public String createRefreshToken(User user) {

        String rawToken = UUID.randomUUID() + UUID.randomUUID().toString();
        String hash = encoder.encode(rawToken);

        RefreshToken token = new RefreshToken();
        token.setUser(user);
        token.setTokenHash(hash);
        token.setExpiresAt(Instant.now().plus(30, ChronoUnit.DAYS));

        repo.save(token);
        return rawToken;
    }

    /**
     * Verify refresh token and return the associated user
     */
    public User verifyRefreshToken(String rawToken) {
        // Get all valid tokens (not revoked, not expired)
        List<RefreshToken> validTokens = repo.findAllByRevokedFalseAndExpiresAtAfter(Instant.now());

        // Find matching token by comparing hash
        for (RefreshToken token : validTokens) {
            if (encoder.matches(rawToken, token.getTokenHash())) {
                return token.getUser();
            }
        }

        throw new UsernameNotFoundException("Invalid or expired refresh token");
    }

    /**
     * Revoke a specific refresh token
     */
    @Transactional
    public void revokeToken(String rawToken) {
        List<RefreshToken> validTokens = repo.findAllByRevokedFalseAndExpiresAtAfter(Instant.now());

        for (RefreshToken token : validTokens) {
            if (encoder.matches(rawToken, token.getTokenHash())) {
                token.setRevoked(true);
                repo.save(token);
                return;
            }
        }
    }

    /**
     * Revoke all refresh tokens for a user (logout from all devices)
     */
    @Transactional
    public void revokeAllUserTokens(Long userId) {
        repo.deleteByUser_Id(userId);
    }
}
