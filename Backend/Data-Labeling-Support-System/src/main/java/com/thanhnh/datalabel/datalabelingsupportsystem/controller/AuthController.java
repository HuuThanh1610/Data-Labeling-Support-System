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
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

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
            @RequestBody LoginRequest request,
            HttpServletResponse response) {

        //Authenticate
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getUsername(),
                        request.getPassword())
        );

        //Load user
        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow();

        //Generate tokens
        String accessToken = jwtUtil.generateAccessToken(user.getUsername(), user.getRole().getName());
        String refreshToken = refreshTokenService.createRefreshToken(user);

        //Set refresh token cookie
        ResponseCookie cookie = ResponseCookie.from("refreshToken", refreshToken)
                .httpOnly(true)
                .secure(true)           // HTTPS only
                .sameSite("Strict")
                .path("/auth/refresh")
                .build();

        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

        //Build user DTO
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

        //Return access token and user info
        return ResponseEntity.ok(LoginResponse.builder()
                .accessToken(accessToken)
                .user(userDTO)
                .build());
    }
}