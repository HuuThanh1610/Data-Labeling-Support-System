package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.CreateProjectRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.MemberRole;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.ProjectMemberRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.ProjectMemberResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.project.ProjectResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Project;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectMember;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.User;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectMemberRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ProjectService {
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final UserRepository userRepository;

    @Transactional
    public ProjectResponse createProject(CreateProjectRequest request) {
        // Lấy manager từ request hoặc current user
        User manager;
        if (request.getManagerId() != null) {
            manager = userRepository.findById(request.getManagerId())
                    .orElseThrow(() -> new RuntimeException("Manager not found with id: " + request.getManagerId()));
        } else {
            manager = (User) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        }
        
        // Tạo project
        Project project = new Project();
        project.setManager(manager);
        project.setName(request.getName());
        project.setDescription(request.getDescription());
        project.setStatus(request.getStatus());
        project.setStartDate(request.getStartDate());
        project.setEndDate(request.getEndDate());
        
        Project savedProject = projectRepository.save(project);
        
        // Thêm thành viên vào project
        if (request.getMembers() != null && !request.getMembers().isEmpty()) {
            for (ProjectMemberRequest memberRequest : request.getMembers()) {
                User user = userRepository.findById(memberRequest.getUserId())
                        .orElseThrow(() -> new RuntimeException("User not found with id: " + memberRequest.getUserId()));
                
                ProjectMember projectMember = new ProjectMember();
                projectMember.setProject(savedProject);
                projectMember.setUser(user);
                projectMember.setProjectRole(memberRequest.getRole().toProjectRole());
                
                projectMemberRepository.save(projectMember);
            }
        }
        
        return mapToResponse(savedProject);
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> getAllProjects() {
        return projectRepository.findByIsDeletedFalse()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ProjectResponse getProjectById(Long id) {
        Project project = projectRepository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Project not found with id: " + id));
        return mapToResponse(project);
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> getProjectsByManager(Long managerId) {
        return projectRepository.findByManagerIdAndIsDeletedFalse(managerId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public void deleteProject(Long id) {
        Project project = projectRepository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Project not found with id: " + id));
        project.setIsDeleted(true);
        projectRepository.save(project);
    }

    private ProjectResponse mapToResponse(Project project) {
        // Lấy danh sách thành viên
        List<ProjectMemberResponse> members = projectMemberRepository
                .findByProjectIdAndIsActiveTrue(project.getId())
                .stream()
                .map(this::mapToMemberResponse)
                .collect(Collectors.toList());
        
        // Lấy danh sách dataset IDs
        List<Long> datasetIds = project.getDatasets().stream()
                .filter(dataset -> !dataset.getIsDeleted())
                .map(dataset -> dataset.getId())
                .collect(Collectors.toList());
        
        ProjectResponse response = new ProjectResponse();
        response.setId(project.getId());
        response.setManagerId(project.getManager().getId());
        response.setManagerName(project.getManager().getFullName());
        response.setName(project.getName());
        response.setDescription(project.getDescription());
        response.setStatus(project.getStatus());
        response.setCreatedAt(project.getCreatedAt());
        response.setStartDate(project.getStartDate());
        response.setEndDate(project.getEndDate());
        response.setMembers(members);
        response.setDatasetIds(datasetIds);
        
        return response;
    }
    
    private ProjectMemberResponse mapToMemberResponse(ProjectMember member) {
        return new ProjectMemberResponse(
                member.getUser().getId(),
                member.getUser().getFullName(),
                member.getUser().getEmail(),
                MemberRole.fromProjectRole(member.getProjectRole())
        );
    }
}
