package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.LoginRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.LoginResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.RegisterRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.UserDTO;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.UserRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.AuthService;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.RefreshTokenService;
import com.thanhnh.datalabel.datalabelingsupportsystem.util.JwtUtil;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.Arrays;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

        private final AuthenticationManager authenticationManager;
        private final JwtUtil jwtUtil;
        private final UserRepository userRepository;
        private final RefreshTokenService refreshTokenService;
        private final AuthService authService;

        @PostMapping("/register")
        public ResponseEntity<?> register(
                        @Valid @RequestBody RegisterRequest request) {

                authService.register(request);
                return ResponseEntity.ok("Register successfully");
        }

        @PostMapping("/login")
        public ResponseEntity<LoginResponse> login(
                        @Valid @RequestBody LoginRequest request,
                        HttpServletResponse response) {

                // Authenticate
                authenticationManager.authenticate(
                                new UsernamePasswordAuthenticationToken(
                                                request.getUsername(),
                                                request.getPassword()));

                // Load user
                User user = userRepository.findByUsername(request.getUsername())
                                .orElseThrow();

                // Generate tokens
                String accessToken = jwtUtil.generateAccessToken(user.getUsername(), user.getRole().getName());
                String refreshToken = refreshTokenService.createRefreshToken(user);

                // Set refresh token cookie
                ResponseCookie cookie = ResponseCookie.from("refreshToken", refreshToken)
                                .httpOnly(true)
                                .secure(true) // HTTPS only
                                .sameSite("Strict")
                                .path("/auth/refresh")
                                .build();

                response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

                // Build user DTO
                UserDTO userDTO = UserDTO.builder()
                                .id(user.getId())
                                .username(user.getUsername())
                                .email(user.getEmail())
                                .fullName(user.getFullName())
                                .status(user.getStatus())
                                .roleId(user.getRole().getId())
                                .roleName(user.getRole().getName())
                                .createdAt(user.getCreatedAt())
                                .build();

                // Return access token and user info
                return ResponseEntity.ok(LoginResponse.builder()
                                .accessToken(accessToken)
                                .user(userDTO)
                                .build());
        }

        @PostMapping("/refresh")
        public ResponseEntity<LoginResponse> refresh(
                        HttpServletRequest request,
                        HttpServletResponse response) {

                // Extract refresh token from cookie
                String refreshToken = extractRefreshTokenFromCookie(request);
                if (refreshToken == null) {
                        return ResponseEntity.status(401).build();
                }

                // Verify refresh token and get user
                User user = refreshTokenService.verifyRefreshToken(refreshToken);

                // Generate new access token
                String newAccessToken = jwtUtil.generateAccessToken(user.getUsername(), user.getRole().getName());

                // Optional: Rotate refresh token (generate new one and revoke old)
                refreshTokenService.revokeToken(refreshToken);
                String newRefreshToken = refreshTokenService.createRefreshToken(user);

                // Set new refresh token cookie
                ResponseCookie cookie = ResponseCookie.from("refreshToken", newRefreshToken)
                                .httpOnly(true)
                                .secure(true)
                                .sameSite("Strict")
                                .path("/auth/refresh")
                                .maxAge(30 * 24 * 60 * 60) // 30 days
                                .build();

                response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

                // Build user DTO
                UserDTO userDTO = UserDTO.builder()
                                .id(user.getId())
                                .username(user.getUsername())
                                .email(user.getEmail())
                                .fullName(user.getFullName())
                                .status(user.getStatus())
                                .roleId(user.getRole().getId())
                                .roleName(user.getRole().getName())
                                .createdAt(user.getCreatedAt())
                                .build();

                return ResponseEntity.ok(LoginResponse.builder()
                                .accessToken(newAccessToken)
                                .user(userDTO)
                                .build());
        }

        @PostMapping("/logout")
        public ResponseEntity<?> logout(
                        HttpServletRequest request,
                        HttpServletResponse response) {

                // Extract and revoke refresh token
                String refreshToken = extractRefreshTokenFromCookie(request);
                if (refreshToken != null) {
                        refreshTokenService.revokeToken(refreshToken);
                }

                // Clear refresh token cookie
                ResponseCookie cookie = ResponseCookie.from("refreshToken", "")
                                .httpOnly(true)
                                .secure(true)
                                .sameSite("Strict")
                                .path("/auth/refresh")
                                .maxAge(0) // Delete cookie
                                .build();

                response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

                // Clear security context
                SecurityContextHolder.clearContext();

                return ResponseEntity.ok("Logout successfully");
        }

        // Helper method to extract refresh token from cookie
        private String extractRefreshTokenFromCookie(HttpServletRequest request) {
                if (request.getCookies() == null) {
                        return null;
                }

                return Arrays.stream(request.getCookies())
                                .filter(cookie -> "refreshToken".equals(cookie.getName()))
                                .map(Cookie::getValue)
                                .findFirst()
                                .orElse(null);
        }
}