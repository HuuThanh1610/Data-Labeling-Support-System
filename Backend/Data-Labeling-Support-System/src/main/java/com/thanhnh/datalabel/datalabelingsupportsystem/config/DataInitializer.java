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
    private final AnnotationTaskRepository taskRepository;
    private final AnnotationRepository annotationRepository;
    private final ReviewRepository reviewRepository;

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
        // Always check and create missing data
        long projectCount = projectRepository.count();
        long annotationCount = annotationRepository.count();
        
        log.info("Current counts - Projects: {}, Annotations: {}", projectCount, annotationCount);
        
        if (projectCount > 0 && annotationCount > 0) {
            log.info("Sample data already complete, skipping initialization");
            return;
        }
        
        if (annotationCount == 0 && projectCount > 0) {
            log.info("Creating sample annotations and reviews...");
            
            // Load existing data from database
            Project project1 = projectRepository.findById(1L)
                .orElseThrow(() -> new RuntimeException("Project 1 not found"));
            Dataset dataset1 = datasetRepository.findById(1L)
                .orElseThrow(() -> new RuntimeException("Dataset 1 not found"));
            LabelSchema labelSchema1 = labelSchemaRepository.findAll().stream()
                .filter(ls -> ls.getProject().getId().equals(1L))
                .findFirst()
                .orElseThrow(() -> new RuntimeException("LabelSchema for project 1 not found"));
            
            User annotator1 = userRepository.findByUsername("annotator")
                .orElseThrow(() -> new RuntimeException("Annotator user not found"));
            User annotator2 = userRepository.findByUsername("annotator2")
                .orElseThrow(() -> new RuntimeException("Annotator2 user not found"));
            User reviewer = userRepository.findByUsername("reviewer")
                .orElseThrow(() -> new RuntimeException("Reviewer user not found"));
            
            createAnnotationTasksAndAnnotations(project1, dataset1, labelSchema1, annotator1, annotator2, reviewer);
            return;
        }
        
        User manager = userRepository.findByUsername("manager")
            .orElseThrow(() -> new RuntimeException("Manager user not found"));
        User admin = userRepository.findByUsername("admin")
            .orElseThrow(() -> new RuntimeException("Admin user not found"));
        User annotator1 = userRepository.findByUsername("annotator")
            .orElseThrow(() -> new RuntimeException("Annotator user not found"));
        User annotator2 = userRepository.findByUsername("annotator2")
            .orElseThrow(() -> new RuntimeException("Annotator2 user not found"));
        User annotator3 = userRepository.findByUsername("annotator3")
            .orElseThrow(() -> new RuntimeException("Annotator3 user not found"));
        User reviewer1 = userRepository.findByUsername("reviewer")
            .orElseThrow(() -> new RuntimeException("Reviewer user not found"));
        User reviewer2 = userRepository.findByUsername("reviewer2")
            .orElseThrow(() -> new RuntimeException("Reviewer2 user not found"));
        
        // Project 1: Traffic Sign Detection
        Project project1 = createProject(
            manager,
            "Traffic Sign Detection",
            "Object detection project for identifying and classifying traffic signs using bounding boxes",
            ProjectStatus.ACTIVE,
            LocalDateTime.now().minusDays(30),
            LocalDateTime.now().plusDays(60)
        );
        
        // Add members to project 1
        addProjectMember(project1, annotator1, ProjectRole.ANNOTATOR);
        addProjectMember(project1, annotator2, ProjectRole.ANNOTATOR);
        addProjectMember(project1, reviewer1, ProjectRole.REVIEWER);
        
        // Create dataset for project 1
        Dataset dataset1 = createDataset(project1, "Traffic Signs Dataset");
        
        // Create data items
        createDataItem(dataset1, "stop_sign_001.jpg", "/uploads/projects/1/datasets/1/stop_sign_001.jpg");
        createDataItem(dataset1, "yield_sign_001.jpg", "/uploads/projects/1/datasets/1/yield_sign_001.jpg");
        createDataItem(dataset1, "speed_limit_001.jpg", "/uploads/projects/1/datasets/1/speed_limit_001.jpg");
        
        // Create label schema and labels for project 1
        LabelSchema schema1 = createLabelSchema(project1, "Traffic Sign Types", AnnotationType.BOUNDING_BOX, 
            "Label schema for traffic sign classification");
        
        createLabel(schema1, "Stop Sign", "#FF0000", "S");
        createLabel(schema1, "Yield Sign", "#FFA500", "Y");
        createLabel(schema1, "Speed Limit", "#0000FF", "L");
        createLabel(schema1, "Warning Sign", "#FFFF00", "W");
        
        // Create guidelines
        createGuideline(project1, "How to Label Traffic Signs", 
            "## Labeling Guidelines\n\n1. Draw tight bounding boxes around each sign\n2. Include the entire sign including borders\n3. Classify according to sign type\n4. Handle occlusions carefully");
        
        // Project 2: Medical Image Segmentation
        Project project2 = createProject(
            admin,
            "Medical Image Segmentation",
            "Segmentation project for identifying tumors in medical scans",
            ProjectStatus.ACTIVE,
            LocalDateTime.now().minusDays(15),
            LocalDateTime.now().plusDays(90)
        );
        
        // Add members to project 2
        addProjectMember(project2, annotator2, ProjectRole.ANNOTATOR);
        addProjectMember(project2, annotator3, ProjectRole.ANNOTATOR);
        addProjectMember(project2, reviewer2, ProjectRole.REVIEWER);
        addProjectMember(project2, manager, ProjectRole.MANAGER);
        
        // Create dataset for project 2
        Dataset dataset2 = createDataset(project2, "Medical Scans");
        
        createDataItem(dataset2, "scan_001.dcm", "/uploads/projects/2/datasets/2/scan_001.dcm");
        createDataItem(dataset2, "scan_002.dcm", "/uploads/projects/2/datasets/2/scan_002.dcm");
        
        // Create label schema for project 2
        LabelSchema schema2 = createLabelSchema(project2, "Tumor Classification", AnnotationType.SEGMENTATION,
            "Segmentation schema for tumor identification");
        
        createLabel(schema2, "Benign", "#00FF00", "B");
        createLabel(schema2, "Malignant", "#FF0000", "M");
        createLabel(schema2, "Unclear", "#FFAA00", "U");
        
        createGuideline(project2, "Medical Image Annotation Guide",
            "## Medical Image Guidelines\n\n1. Carefully outline tumor boundaries\n2. Consult with medical professionals when uncertain\n3. Mark unclear cases for review");
        
        // Project 3: Text Classification (Draft)
        Project project3 = createProject(
            manager,
            "Sentiment Analysis Dataset",
            "Text classification project for sentiment analysis",
            ProjectStatus.DRAFT,
            LocalDateTime.now().plusDays(7),
            LocalDateTime.now().plusDays(120)
        );
        
        addProjectMember(project3, annotator1, ProjectRole.ANNOTATOR);
        addProjectMember(project3, annotator3, ProjectRole.ANNOTATOR);
        addProjectMember(project3, reviewer1, ProjectRole.REVIEWER);
        
        Dataset dataset3 = createDataset(project3, "Customer Reviews");
        
        LabelSchema schema3 = createLabelSchema(project3, "Sentiment Labels", AnnotationType.CLASSIFICATION,
            "Classification schema for sentiment analysis");
        
        createLabel(schema3, "Positive", "#00FF00", "P");
        createLabel(schema3, "Negative", "#FF0000", "N");
        createLabel(schema3, "Neutral", "#808080", "U");
        
        // Create annotation tasks and sample annotations for Project 1
        createAnnotationTasksAndAnnotations(project1, dataset1, schema1, annotator1, annotator2, reviewer1);
        
        // Create annotation tasks and sample annotations for Project 2
        createAnnotationTasksAndAnnotations(project2, dataset2, schema2, annotator2, annotator3, reviewer2);
        
        log.info("Sample projects and data initialized successfully");
    }
    
    private void createAnnotationTasksAndAnnotations(Project project, Dataset dataset, LabelSchema schema, 
                                                    User annotator1, User annotator2, User reviewer) {
        // Create annotation task 1
        AnnotationTask task1 = createAnnotationTask(project, dataset, schema, TaskStatus.APPROVED, 
            LocalDateTime.now().plusDays(7));
        
        // Create annotations for task 1
        if (dataset.getName().contains("Traffic")) {
            // Traffic sign annotations
            DataItem item1 = dataItemRepository.findByDatasetIdAndIsDeletedFalse(dataset.getId()).get(0);
            Annotation annotation1 = createAnnotation(task1, item1, annotator1, 
                createBoundingBoxData("Stop Sign", 100, 150, 200, 250), 120);
            
            // Create review for this annotation
            createReview(annotation1, reviewer, ReviewStatus.APPROVED, "Good annotation, accurate boundaries");
            
            if (dataItemRepository.findByDatasetIdAndIsDeletedFalse(dataset.getId()).size() > 1) {
                DataItem item2 = dataItemRepository.findByDatasetIdAndIsDeletedFalse(dataset.getId()).get(1);
                Annotation annotation2 = createAnnotation(task1, item2, annotator2, 
                    createBoundingBoxData("Yield Sign", 120, 180, 220, 280), 95);
                createReview(annotation2, reviewer, ReviewStatus.APPROVED, "Perfect labeling");
            }
        } else if (dataset.getName().contains("Medical")) {
            // Medical scan annotations
            DataItem item1 = dataItemRepository.findByDatasetIdAndIsDeletedFalse(dataset.getId()).get(0);
            Annotation annotation1 = createAnnotation(task1, item1, annotator1, 
                createSegmentationData("Benign", new int[][]{{50, 60}, {70, 80}, {90, 100}}), 300);
            createReview(annotation1, reviewer, ReviewStatus.APPROVED, "Accurate segmentation");
            
            if (dataItemRepository.findByDatasetIdAndIsDeletedFalse(dataset.getId()).size() > 1) {
                DataItem item2 = dataItemRepository.findByDatasetIdAndIsDeletedFalse(dataset.getId()).get(1);
                Annotation annotation2 = createAnnotation(task1, item2, annotator2, 
                    createSegmentationData("Malignant", new int[][]{{100, 110}, {120, 130}}), 350);
                createReview(annotation2, reviewer, ReviewStatus.NEED_FIX, "Please check the boundary precision");
            }
        }
        
        // Create task 2 - in progress
        AnnotationTask task2 = createAnnotationTask(project, dataset, schema, TaskStatus.IN_PROGRESS, 
            LocalDateTime.now().plusDays(14));
        
        // Create task 3 - assigned but not started
        createAnnotationTask(project, dataset, schema, TaskStatus.ASSIGNED, 
            LocalDateTime.now().plusDays(21));
    }
    
    private AnnotationTask createAnnotationTask(Project project, Dataset dataset, LabelSchema schema, 
                                               TaskStatus status, LocalDateTime dueDate) {
        Optional<AnnotationTask> existingTask = taskRepository.findByProjectIdAndDatasetIdAndLabelSchemaId(
            project.getId(),
            dataset.getId(),
            schema.getId()
        );

        if (existingTask.isPresent()) {
            AnnotationTask task = existingTask.get();
            log.info(
                "Annotation task already exists for project {}, dataset {}, schema {}. Reusing task id={}",
                project.getName(),
                dataset.getName(),
                schema.getSchemaName(),
                task.getId()
            );
            return task;
        }

        AnnotationTask task = new AnnotationTask();
        task.setProject(project);
        task.setDataset(dataset);
        task.setLabelSchema(schema);
        task.setStatus(status);
        task.setDueDate(dueDate);
        AnnotationTask saved = taskRepository.save(task);
        log.info("Created annotation task with status {} for project {}", status, project.getName());
        return saved;
    }
    
    private Annotation createAnnotation(AnnotationTask task, DataItem dataItem, User annotator, 
                                       Map<String, Object> resultData, int timeSpent) {
        Annotation annotation = new Annotation();
        annotation.setTask(task);
        annotation.setDataItem(dataItem);
        annotation.setAnnotator(annotator);
        annotation.setResultData(resultData);
        annotation.setTimeSpentSeconds(timeSpent);
        Annotation saved = annotationRepository.save(annotation);
        log.info("Created annotation by {} for item {}", annotator.getUsername(), dataItem.getFileName());
        return saved;
    }
    
    private Review createReview(Annotation annotation, User reviewer, ReviewStatus status, String comment) {
        Review review = new Review();
        review.setAnnotation(annotation);
        review.setReviewer(reviewer);
        review.setStatus(status);
        review.setComment(comment);
        Review saved = reviewRepository.save(review);
        log.info("Created review with status {} by {}", status, reviewer.getUsername());
        return saved;
    }
    
    private Map<String, Object> createBoundingBoxData(String label, int x, int y, int width, int height) {
        Map<String, Object> data = new HashMap<>();
        data.put("label", label);
        data.put("x", x);
        data.put("y", y);
        data.put("width", width);
        data.put("height", height);
        data.put("type", "bounding_box");
        return data;
    }
    
    private Map<String, Object> createSegmentationData(String label, int[][] points) {
        Map<String, Object> data = new HashMap<>();
        data.put("label", label);
        data.put("points", points);
        data.put("type", "segmentation");
        return data;
    }
    
    private Map<String, Object> createClassificationData(String label, double confidence) {
        Map<String, Object> data = new HashMap<>();
        data.put("label", label);
        data.put("confidence", confidence);
        data.put("type", "classification");
        return data;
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
    
    private void createDataItem(Dataset dataset, String fileName, String fileUrl) {
        DataItem item = new DataItem();
        item.setDataset(dataset);
        item.setFileName(fileName);
        item.setFileUrl(fileUrl);
        item.setMetadata(new HashMap<>());
        item.setIsDeleted(false);
        dataItemRepository.save(item);
        log.info("Created data item: {}", fileName);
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
    
    private void createGuideline(Project project, String title, String content) {
        LabelingGuideline guideline = new LabelingGuideline();
        guideline.setProject(project);
        guideline.setTitle(title);
        guideline.setContentMarkdown(content);
        guidelineRepository.save(guideline);
        log.info("Created guideline: {} for project {}", title, project.getName());
    }
}
