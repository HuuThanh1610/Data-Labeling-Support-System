package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.CreateUserRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.ImportUserResult;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.UpdateUserRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.UserDTO;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Role;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.UserStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.RoleRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class UserService {
    
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    
    /**
     * Get all users with pagination
     */
    public Page<UserDTO> getAllUsers(Pageable pageable) {
        return userRepository.findAll(pageable)
                .map(this::convertToDTO);
    }
    
    /**
     * Get user by ID
     */
    public UserDTO getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + id));
        return convertToDTO(user);
    }
    
    /**
     * Create new user
     */
    @Transactional
    public UserDTO createUser(CreateUserRequest request) {
        // Check if username already exists
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new RuntimeException("Username already exists: " + request.getUsername());
        }
        
        // Check if email already exists
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already exists: " + request.getEmail());
        }
        
        // Get role
        Role role = roleRepository.findById(request.getRoleId())
                .orElseThrow(() -> new RuntimeException("Role not found with id: " + request.getRoleId()));
        
        // Validate: Cannot create user with ADMIN role
        if ("ADMIN".equals(role.getName())) {
            throw new RuntimeException("Cannot create user with ADMIN role");
        }
        
        // Create new user
        User user = new User();
        user.setUsername(request.getUsername());
        user.setEmail(request.getEmail());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setFullName(request.getFullName());
        user.setRole(role);
        user.setStatus(UserStatus.ACTIVE);
        
        User savedUser = userRepository.save(user);
        return convertToDTO(savedUser);
    }
    
    /**
     * Update user
     */
    @Transactional
    public UserDTO updateUser(Long id, UpdateUserRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + id));
        
        // Validate: Cannot update user with ADMIN role
        if ("ADMIN".equals(user.getRole().getName())) {
            throw new RuntimeException("Cannot update user with ADMIN role");
        }
        
        // Update email if provided
        if (request.getEmail() != null && !request.getEmail().equals(user.getEmail())) {
            if (userRepository.existsByEmail(request.getEmail())) {
                throw new RuntimeException("Email already exists: " + request.getEmail());
            }
            user.setEmail(request.getEmail());
        }
        
        // Update password if provided
        if (request.getPassword() != null && !request.getPassword().isEmpty()) {
            user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        }
        
        // Update full name if provided
        if (request.getFullName() != null) {
            user.setFullName(request.getFullName());
        }
        
        // Update role if provided
        if (request.getRoleId() != null) {
            Role role = roleRepository.findById(request.getRoleId())
                    .orElseThrow(() -> new RuntimeException("Role not found with id: " + request.getRoleId()));
            
            // Validate: Cannot update user to ADMIN role
            if ("ADMIN".equals(role.getName())) {
                throw new RuntimeException("Cannot update user to ADMIN role");
            }
            
            user.setRole(role);
        }
        
        // Update status if provided
        if (request.getStatus() != null) {
            user.setStatus(request.getStatus());
        }
        
        User updatedUser = userRepository.save(user);
        return convertToDTO(updatedUser);
    }
    
    /**
     * Update user status (soft delete)
     */
    @Transactional
    public UserDTO updateUserStatus(Long id, UserStatus status) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + id));
        
        // Validate: Cannot update status of user with ADMIN role
        if ("ADMIN".equals(user.getRole().getName())) {
            throw new RuntimeException("Cannot update status of user with ADMIN role");
        }
        
        user.setStatus(status);
        User updatedUser = userRepository.save(user);
        return convertToDTO(updatedUser);
    }

    /**
     * Get users by role names (only ACTIVE users)
     */
    public List<UserDTO> getUsersByRoles(List<String> roleNames) {
        return userRepository.findByRole_NameInAndStatus(roleNames, UserStatus.ACTIVE)
                .stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }
    
    /**
     * Import users from Excel file
     * Excel format: username | email | password | fullName | roleName
     */
    @Transactional
    public ImportUserResult importUsersFromExcel(MultipartFile file) throws IOException {
        ImportUserResult result = ImportUserResult.builder()
                .totalRows(0)
                .successCount(0)
                .failureCount(0)
                .successfulUsers(new ArrayList<>())
                .errors(new ArrayList<>())
                .build();
        
        try (Workbook workbook = new XSSFWorkbook(file.getInputStream())) {
            Sheet sheet = workbook.getSheetAt(0);
            int rowNumber = 0;
            
            for (Row row : sheet) {
                rowNumber++;
                
                // Skip header row
                if (rowNumber == 1) {
                    continue;
                }
                
                result.setTotalRows(result.getTotalRows() + 1);
                
                try {
                    // Read cell values
                    String username = getCellValueAsString(row.getCell(0));
                    String email = getCellValueAsString(row.getCell(1));
                    String password = getCellValueAsString(row.getCell(2));
                    String fullName = getCellValueAsString(row.getCell(3));
                    String roleName = getCellValueAsString(row.getCell(4));
                    
                    // Validate required fields
                    if (username == null || username.trim().isEmpty()) {
                        throw new RuntimeException("Username is required");
                    }
                    if (email == null || email.trim().isEmpty()) {
                        throw new RuntimeException("Email is required");
                    }
                    if (password == null || password.trim().isEmpty()) {
                        throw new RuntimeException("Password is required");
                    }
                    if (roleName == null || roleName.trim().isEmpty()) {
                        throw new RuntimeException("Role name is required");
                    }
                    
                    // Validate: Cannot import ADMIN role
                    if ("ADMIN".equalsIgnoreCase(roleName.trim())) {
                        throw new RuntimeException("Cannot import user with ADMIN role");
                    }
                    
                    // Check if username already exists
                    if (userRepository.existsByUsername(username.trim())) {
                        throw new RuntimeException("Username already exists");
                    }
                    
                    // Check if email already exists
                    if (userRepository.existsByEmail(email.trim())) {
                        throw new RuntimeException("Email already exists");
                    }
                    
                    // Get role by name
                    Role role = roleRepository.findByName(roleName.trim().toUpperCase())
                            .orElseThrow(() -> new RuntimeException("Role not found: " + roleName));
                    
                    // Create new user
                    User user = new User();
                    user.setUsername(username.trim());
                    user.setEmail(email.trim());
                    user.setPasswordHash(passwordEncoder.encode(password));
                    user.setFullName(fullName != null ? fullName.trim() : "");
                    user.setRole(role);
                    user.setStatus(UserStatus.ACTIVE);
                    
                    User savedUser = userRepository.save(user);
                    result.getSuccessfulUsers().add(convertToDTO(savedUser));
                    result.setSuccessCount(result.getSuccessCount() + 1);
                    
                } catch (Exception e) {
                    result.setFailureCount(result.getFailureCount() + 1);
                    result.getErrors().add(ImportUserResult.ImportError.builder()
                            .row(rowNumber)
                            .username(getCellValueAsString(row.getCell(0)))
                            .email(getCellValueAsString(row.getCell(1)))
                            .fullName(getCellValueAsString(row.getCell(3)))
                            .error(e.getMessage())
                            .build());
                }
            }
        }
        
        return result;
    }
    
    /**
     * Helper method to get cell value as string
     */
    private String getCellValueAsString(Cell cell) {
        if (cell == null) {
            return null;
        }
        
        return switch (cell.getCellType()) {
            case STRING -> cell.getStringCellValue();
            case NUMERIC -> String.valueOf((long) cell.getNumericCellValue());
            case BOOLEAN -> String.valueOf(cell.getBooleanCellValue());
            case FORMULA -> cell.getCellFormula();
            default -> null;
        };
    }
    
    /**
     * Convert User entity to UserDTO
     */
    private UserDTO convertToDTO(User user) {
        return UserDTO.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .status(user.getStatus())
                .roleId(user.getRole().getId())
                .roleName(user.getRole().getName())
                .createdAt(user.getCreatedAt())
                .build();
    }
}

