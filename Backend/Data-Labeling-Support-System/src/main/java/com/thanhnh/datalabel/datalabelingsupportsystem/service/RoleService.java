package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.PageResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.role.CreateRoleRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.role.RoleResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.role.UpdateRoleRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Role;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.RoleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RoleService {

    private final RoleRepository roleRepository;

    // System roles that cannot be deleted
    private static final List<String> SYSTEM_ROLES = Arrays.asList("ADMIN", "MANAGER", "ANNOTATOR", "REVIEWER");

    /**
     * Create a new role
     */
    @Transactional
    public RoleResponse createRole(CreateRoleRequest request) {
        // Check if role name already exists
        if (roleRepository.existsByName(request.getName())) {
            throw new IllegalArgumentException("Role name already exists: " + request.getName());
        }

        Role role = new Role();
        role.setName(request.getName().toUpperCase());
        role.setDescription(request.getDescription());

        role = roleRepository.save(role);
        return mapToResponse(role);
    }

    /**
     * Get role by ID
     */
    @Transactional(readOnly = true)
    public RoleResponse getRole(Long roleId) {
        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> new IllegalArgumentException("Role not found with id: " + roleId));
        return mapToResponse(role);
    }

    /**
     * Get all roles with pagination
     */
    @Transactional(readOnly = true)
    public PageResponse<RoleResponse> getAllRoles(Pageable pageable) {
        Page<Role> rolesPage = roleRepository.findAll(pageable);
        Page<RoleResponse> responsePage = rolesPage.map(this::mapToResponse);
        return PageResponse.of(responsePage);
    }

    /**
     * Get all roles without pagination
     */
    @Transactional(readOnly = true)
    public List<RoleResponse> getAllRoles() {
        List<Role> roles = roleRepository.findAll();
        return roles.stream()
                .map(this::mapToResponse)
                .toList();
    }

    /**
     * Update role
     */
    @Transactional
    public RoleResponse updateRole(Long roleId, UpdateRoleRequest request) {
        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> new IllegalArgumentException("Role not found with id: " + roleId));

        // Check if it's a system role
        if (SYSTEM_ROLES.contains(role.getName())) {
            throw new IllegalArgumentException("Cannot modify system role: " + role.getName());
        }

        // Update name if provided
        if (request.getName() != null && !request.getName().equals(role.getName())) {
            String newName = request.getName().toUpperCase();
            if (roleRepository.existsByName(newName)) {
                throw new IllegalArgumentException("Role name already exists: " + newName);
            }
            role.setName(newName);
        }

        // Update description if provided
        if (request.getDescription() != null) {
            role.setDescription(request.getDescription());
        }

        role = roleRepository.save(role);
        return mapToResponse(role);
    }

    /**
     * Delete role
     */
    @Transactional
    public void deleteRole(Long roleId) {
        Role role = roleRepository.findById(roleId)
                .orElseThrow(() -> new IllegalArgumentException("Role not found with id: " + roleId));

        // Check if it's a system role
        if (SYSTEM_ROLES.contains(role.getName())) {
            throw new IllegalArgumentException("Cannot delete system role: " + role.getName());
        }

        // Check if role is assigned to any users
        int userCount = role.getUsers() != null ? role.getUsers().size() : 0;
        if (userCount > 0) {
            throw new IllegalArgumentException(
                    "Cannot delete role: " + userCount + " user(s) are assigned this role");
        }

        roleRepository.delete(role);
    }

    /**
     * Initialize default roles if not exist
     */
    @Transactional
    public void initializeDefaultRoles() {
        for (String roleName : SYSTEM_ROLES) {
            if (!roleRepository.existsByName(roleName)) {
                Role role = new Role();
                role.setName(roleName);
                role.setDescription("System role: " + roleName);
                roleRepository.save(role);
            }
        }
    }

    /**
     * Map Role entity to RoleResponse
     */
    private RoleResponse mapToResponse(Role role) {
        return RoleResponse.builder()
                .id(role.getId())
                .name(role.getName())
                .description(role.getDescription())
                .isSystemRole(SYSTEM_ROLES.contains(role.getName()))
                .userCount(role.getUsers() != null ? role.getUsers().size() : 0)
                .build();
    }
}
