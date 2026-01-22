package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/user")
@Tag(name = "User Management", description = "User management APIs with role-based access")
@SecurityRequirement(name = "bearerAuth")
public class UserController {

    @GetMapping("/profile")
    @Operation(summary = "Get current user profile", description = "Get the profile of the currently authenticated user")
    public ResponseEntity<?> getCurrentUser(@AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(userDetails);
    }

    @GetMapping("/admin/dashboard")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Admin Dashboard", description = "Access admin dashboard - ADMIN role required")
    public ResponseEntity<String> adminDashboard() {
        return ResponseEntity.ok("Welcome to Admin Dashboard");
    }

    @GetMapping("/manager/projects")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Operation(summary = "Manager Projects", description = "Manage projects - ADMIN or MANAGER role required")
    public ResponseEntity<String> managerProjects() {
        return ResponseEntity.ok("Manager Projects");
    }

    @GetMapping("/reviewer/review")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'REVIEWER')")
    @Operation(summary = "Review Tasks", description = "Review labeled data - ADMIN, MANAGER or REVIEWER role required")
    public ResponseEntity<String> reviewTasks() {
        return ResponseEntity.ok("Review Tasks");
    }

    @GetMapping("/annotator/label")
    @Operation(summary = "Label Data", description = "Label data - All authenticated users can access")
    public ResponseEntity<String> labelData() {
        return ResponseEntity.ok("Label Data");
    }
}
