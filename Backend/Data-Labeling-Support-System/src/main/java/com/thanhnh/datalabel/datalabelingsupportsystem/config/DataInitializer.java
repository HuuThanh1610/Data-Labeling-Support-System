package com.thanhnh.datalabel.datalabelingsupportsystem.config;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.*;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.*;

@Configuration
@RequiredArgsConstructor
@Slf4j
public class DataInitializer {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final DatasetRepository datasetRepository;
    private final DataItemRepository dataItemRepository;
    private final LabelSchemaRepository labelSchemaRepository;
    private final LabelRepository labelRepository;
    private final LabelingGuidelineRepository guidelineRepository;
    private final AnnotatorTaskRepository annotatorTaskRepository;
    private final ReviewTaskRepository reviewTaskRepository;

    @Bean
    CommandLineRunner initDatabase() {
        return args -> {
            // Initialize default roles
            List<String> defaultRoles = Arrays.asList("ADMIN", "MANAGER", "REVIEWER", "ANNOTATOR");

            for (String roleName : defaultRoles) {
                if (roleRepository.findByName(roleName).isEmpty()) {
                    Role role = new Role(roleName);
                    roleRepository.save(role);
                    log.info("Created role: {}", roleName);
                } else {
                    log.info("Role already exists: {}", roleName);
                }
            }

            // Create default users for each role
            createDefaultUser("admin", "admin@datalabel.com", "Admin@123",
                    "System Administrator", "ADMIN");

            createDefaultUser("manager", "manager@datalabel.com", "Manager@123",
                    "Project Manager", "MANAGER");

            createDefaultUser("reviewer", "reviewer@datalabel.com", "Reviewer@123",
                    "Data Reviewer", "REVIEWER");

            createDefaultUser("annotator", "annotator@datalabel.com", "Annotator@123",
                    "Data Annotator", "ANNOTATOR");

            // Create additional test users
            createDefaultUser("annotator2", "annotator2@datalabel.com", "Annotator@123",
                    "Alice Smith", "ANNOTATOR");

            createDefaultUser("annotator3", "annotator3@datalabel.com", "Annotator@123",
                    "Bob Johnson", "ANNOTATOR");

            createDefaultUser("reviewer2", "reviewer2@datalabel.com", "Reviewer@123",
                    "Charlie Brown", "REVIEWER");

            createDefaultUser("reviewer3", "reviewer3@datalabel.com", "Reviewer@123",
                    "Diana Prince", "REVIEWER");

            // Initialize sample projects with members
            initializeSampleProjects();
        };
    }

    private void createDefaultUser(String username, String email, String password,
            String fullName, String roleName) {
        if (userRepository.findByUsername(username).isEmpty()) {
            Role role = roleRepository.findByName(roleName)
                    .orElseThrow(() -> new RuntimeException(roleName + " role not found"));

            User user = new User();
            user.setUsername(username);
            user.setEmail(email);
            user.setPasswordHash(passwordEncoder.encode(password));
            user.setFullName(fullName);
            user.setStatus(UserStatus.ACTIVE);
            user.setRole(role);

            userRepository.save(user);
            log.info("Created default {} user (username: {}, password: {})",
                    roleName, username, password);
        } else {
            log.info("{} user already exists", username);
        }
    }

    private void initializeSampleProjects() {
        // Check if sample data already exists
        long projectCount = projectRepository.count();

        if (projectCount > 0) {
            log.info("Sample data already exists (found {} projects), skipping initialization", projectCount);
            return;
        }

        log.info("Initializing sample project with tasks...");

        User manager = userRepository.findByUsername("manager")
                .orElseThrow(() -> new RuntimeException("Manager user not found"));
        User annotator1 = userRepository.findByUsername("annotator")
                .orElseThrow(() -> new RuntimeException("Annotator user not found"));
        User annotator2 = userRepository.findByUsername("annotator2")
                .orElseThrow(() -> new RuntimeException("Annotator2 user not found"));
        User reviewer1 = userRepository.findByUsername("reviewer")
                .orElseThrow(() -> new RuntimeException("Reviewer user not found"));

        // Create simple project
        Project project1 = createProject(
                manager,
                "Traffic Sign Detection",
                "Object detection project for identifying and classifying traffic signs",
                ProjectStatus.ACTIVE,
                LocalDateTime.now().minusDays(30),
                LocalDateTime.now().plusDays(60));

        // Add members
        addProjectMember(project1, annotator1, ProjectRole.ANNOTATOR);
        addProjectMember(project1, annotator2, ProjectRole.ANNOTATOR);
        addProjectMember(project1, reviewer1, ProjectRole.REVIEWER);

        // Create dataset
        Dataset dataset1 = createDataset(project1, "Traffic Signs Dataset");

        // Create label schema
        LabelSchema schema1 = createLabelSchema(project1, "Traffic Sign Types", AnnotationType.BOUNDING_BOX,
                "Label schema for traffic sign classification");

        createLabel(schema1, "Stop Sign", "#FF0000", "S");
        createLabel(schema1, "Yield Sign", "#FFA500", "Y");
        createLabel(schema1, "Speed Limit", "#0000FF", "L");

        // Create annotator tasks
        AnnotatorTask annotatorTask1 = createAnnotatorTask(
                annotator1,
                project1,
                dataset1,
                schema1,
                "Label stop signs in dataset",
                "Please label all stop signs with bounding boxes",
                LocalDateTime.now(),
                LocalDateTime.now().plusDays(7),
                AnnotatorTaskStatus.IN_PROGRESS);

        AnnotatorTask annotatorTask2 = createAnnotatorTask(
                annotator2,
                project1,
                dataset1,
                schema1,
                "Label yield signs in dataset",
                "Please label all yield signs with bounding boxes",
                LocalDateTime.now(),
                LocalDateTime.now().plusDays(10),
                AnnotatorTaskStatus.ASSIGNED);

        // Create review task for completed annotator task
        createReviewTask(
                reviewer1,
                annotatorTask1,
                "Review stop sign annotations",
                "Please review the quality of stop sign annotations",
                LocalDateTime.now().plusDays(2),
                LocalDateTime.now().plusDays(9),
                ReviewTaskStatus.ASSIGNED);

        log.info("Sample project and tasks initialized successfully");
    }

    private AnnotatorTask createAnnotatorTask(User annotator, Project project, Dataset dataset,
            LabelSchema schema, String taskName, String description,
            LocalDateTime startDate, LocalDateTime dueDate, AnnotatorTaskStatus status) {
        AnnotatorTask task = new AnnotatorTask();
        task.setAnnotator(annotator);
        task.setProject(project);
        task.setDataset(dataset);
        task.setLabelSchema(schema);
        task.setTaskName(taskName);
        task.setDescription(description);
        task.setStartDate(startDate);
        task.setDueDate(dueDate);
        task.setStatus(status);
        AnnotatorTask saved = annotatorTaskRepository.save(task);
        log.info("Created annotator task '{}' for {} in project {}", taskName, annotator.getUsername(),
                project.getName());
        return saved;
    }

    private ReviewTask createReviewTask(User reviewer, AnnotatorTask annotatorTask, String taskName,
            String description, LocalDateTime startDate, LocalDateTime dueDate,
            ReviewTaskStatus status) {
        ReviewTask task = new ReviewTask();
        task.setReviewer(reviewer);
        task.setAnnotatorTask(annotatorTask);
        task.setTaskName(taskName);
        task.setDescription(description);
        task.setStartDate(startDate);
        task.setDueDate(dueDate);
        task.setStatus(status);
        ReviewTask saved = reviewTaskRepository.save(task);
        log.info("Created review task '{}' for {} to review task '{}'",
                taskName, reviewer.getUsername(), annotatorTask.getTaskName());
        return saved;
    }

    private Project createProject(User manager, String name, String description,
            ProjectStatus status, LocalDateTime startDate, LocalDateTime endDate) {
        Project project = new Project();
        project.setManager(manager);
        project.setName(name);
        project.setDescription(description);
        project.setStatus(status);
        project.setStartDate(startDate);
        project.setEndDate(endDate);
        project.setIsDeleted(false);
        Project saved = projectRepository.save(project);
        log.info("Created project: {}", name);
        return saved;
    }

    private void addProjectMember(Project project, User user, ProjectRole role) {
        ProjectMember member = new ProjectMember();
        member.setProject(project);
        member.setUser(user);
        member.setProjectRole(role);
        member.setIsActive(true);
        projectMemberRepository.save(member);
        log.info("Added {} {} to project {}", role, user.getUsername(), project.getName());
    }

    private Dataset createDataset(Project project, String name) {
        Dataset dataset = new Dataset();
        dataset.setName(name);
        dataset.setIsDeleted(false);

        // Add to both sides of the N-N relationship
        dataset.getProjects().add(project);
        project.getDatasets().add(dataset);

        Dataset saved = datasetRepository.save(dataset);
        projectRepository.save(project);
        log.info("Created dataset: {} for project {}", name, project.getName());
        return saved;
    }

    private LabelSchema createLabelSchema(Project project, String name, AnnotationType type, String description) {
        LabelSchema schema = new LabelSchema();
        schema.setProject(project);
        schema.setSchemaName(name);
        schema.setAnnotationType(type);
        schema.setDescription(description);
        schema.setIsActive(true);
        LabelSchema saved = labelSchemaRepository.save(schema);
        log.info("Created label schema: {} for project {}", name, project.getName());
        return saved;
    }

    private void createLabel(LabelSchema schema, String name, String color, String shortcut) {
        Label label = new Label();
        label.setLabelSchema(schema);
        label.setLabelName(name);
        label.setColorCode(color);
        label.setShortcutKey(shortcut);
        labelRepository.save(label);
        log.info("Created label: {}", name);
    }
}
