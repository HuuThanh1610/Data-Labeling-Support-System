package com.thanhnh.datalabel.datalabelingsupportsystem.controller;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.ApiResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.CreateUserRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.ImportUserResult;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.RoleDTO;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.UpdateUserRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.UserDTO;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.UserStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.RoleRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping()
@RequiredArgsConstructor
@Tag(name = "User Management", description = "User management APIs with role-based access")
@SecurityRequirement(name = "bearerAuth")
public class UserController {

    private final UserService userService;
    private final RoleRepository roleRepository;

    @GetMapping("/user/profile")
    @Operation(summary = "Get current user profile", description = "Get the profile of the currently authenticated user")
    public ResponseEntity<?> getCurrentUser(@AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(userDetails);
    }

    // ====================== ADMIN CRUD OPERATIONS ======================
    
    @GetMapping("/admin/users")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Get all users", description = "Get all users with pagination - ADMIN role required")
    public ResponseEntity<ApiResponse<Page<UserDTO>>> getAllUsers(
            @Parameter(description = "Page number (0-based)")
            @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size")
            @RequestParam(defaultValue = "10") int size,
            @Parameter(description = "Sort field")
            @RequestParam(defaultValue = "id") String sortBy,
            @Parameter(description = "Sort direction (ASC/DESC)")
            @RequestParam(defaultValue = "ASC") String direction
    ) {
        try {
            Sort.Direction sortDirection = Sort.Direction.fromString(direction);
            Pageable pageable = PageRequest.of(page, size, Sort.by(sortDirection, sortBy));
            Page<UserDTO> users = userService.getAllUsers(pageable);
            return ResponseEntity.ok(ApiResponse.success("Users retrieved successfully", users));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Failed to retrieve users: " + e.getMessage()));
        }
    }

    @GetMapping("/admin/roles")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Get all roles", description = "Fetch all roles for user creation - ADMIN role required")
    public ResponseEntity<ApiResponse<List<RoleDTO>>> getAllRoles() {
        try {
            List<RoleDTO> roles = roleRepository.findAll().stream()
                    .map(role -> RoleDTO.builder()
                            .id(role.getId())
                            .name(role.getName())
                            .description(role.getDescription())
                            .build())
                    .collect(Collectors.toList());
            return ResponseEntity.ok(ApiResponse.success("Roles retrieved successfully", roles));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Failed to retrieve roles: " + e.getMessage()));
        }
    }

    @GetMapping("/admin/users/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Get user by ID", description = "Get a specific user by ID - ADMIN role required")
    public ResponseEntity<ApiResponse<UserDTO>> getUserById(
            @Parameter(description = "User ID")
            @PathVariable Long id
    ) {
        try {
            UserDTO user = userService.getUserById(id);
            return ResponseEntity.ok(ApiResponse.success("User retrieved successfully", user));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Failed to retrieve user: " + e.getMessage()));
        }
    }

    @PostMapping("/admin/users")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Create new user", description = "Create a new user - ADMIN role required")
    public ResponseEntity<ApiResponse<UserDTO>> createUser(
            @Parameter(description = "User creation request")
            @Valid @RequestBody CreateUserRequest request
    ) {
        try {
            UserDTO createdUser = userService.createUser(request);
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(ApiResponse.success("User created successfully", createdUser));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Failed to create user: " + e.getMessage()));
        }
    }

    @PutMapping("/admin/users/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Update user", description = "Update an existing user - ADMIN role required")
    public ResponseEntity<ApiResponse<UserDTO>> updateUser(
            @Parameter(description = "User ID")
            @PathVariable Long id,
            @Parameter(description = "User update request")
            @Valid @RequestBody UpdateUserRequest request
    ) {
        try {
            UserDTO updatedUser = userService.updateUser(id, request);
            return ResponseEntity.ok(ApiResponse.success("User updated successfully", updatedUser));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Failed to update user: " + e.getMessage()));
        }
    }

    @PatchMapping("/admin/users/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Update user status", description = "Update user status (ACTIVE/DISABLED) - ADMIN role required. This replaces the delete operation.")
    public ResponseEntity<ApiResponse<UserDTO>> updateUserStatus(
            @Parameter(description = "User ID")
            @PathVariable Long id,
            @Parameter(description = "New user status (ACTIVE/DISABLED)")
            @RequestParam UserStatus status
    ) {
        try {
            UserDTO updatedUser = userService.updateUserStatus(id, status);
            return ResponseEntity.ok(ApiResponse.success("User status updated successfully", updatedUser));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Failed to update user status: " + e.getMessage()));
        }
    }

    @PostMapping(value = "/admin/users/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(
            summary = "Import users from Excel file", 
            description = "Upload an Excel file (.xlsx) to import multiple users. " +
                    "Excel format: Row 1 (Header): username | email | password | fullName | roleName. " +
                    "Data rows start from row 2. roleName must be one of: MANAGER, ANNOTATOR, REVIEWER (ADMIN role is not allowed). " +
                    "Returns summary with successful imports and errors for failed rows."
    )
    public ResponseEntity<ApiResponse<ImportUserResult>> importUsers(
            @Parameter(description = "Excel file (.xlsx) containing user data")
            @RequestParam("file") MultipartFile file
    ) {
        try {
            // Validate file
            if (file.isEmpty()) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(ApiResponse.error("File is empty"));
            }
            
            String filename = file.getOriginalFilename();
            if (filename == null || !filename.endsWith(".xlsx")) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(ApiResponse.error("Only .xlsx files are allowed"));
            }
            
            ImportUserResult result = userService.importUsersFromExcel(file);
            
            String message = String.format("Import completed: %d successful, %d failed out of %d total rows",
                    result.getSuccessCount(), result.getFailureCount(), result.getTotalRows());
            
            return ResponseEntity.ok(ApiResponse.success(message, result));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Failed to import users: " + e.getMessage()));
        }
    }

    // ====================== OTHER ROLE-BASED ENDPOINTS ======================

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

    @GetMapping("/manager/users")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    @Operation(summary = "Get annotators & reviewers", description = "Fetch ACTIVE users with role ANNOTATOR or REVIEWER - accessible to ADMIN and MANAGER")
    public ResponseEntity<ApiResponse<List<UserDTO>>> getAnnotatorsAndReviewers() {
        try {
            List<UserDTO> users = userService.getUsersByRoles(List.of("ANNOTATOR", "REVIEWER"));
            return ResponseEntity.ok(ApiResponse.success("Users retrieved successfully", users));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Failed to retrieve users: " + e.getMessage()));
        }
    }
}
