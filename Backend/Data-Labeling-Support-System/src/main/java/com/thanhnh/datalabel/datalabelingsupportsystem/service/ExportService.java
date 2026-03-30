package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.export.COCOExportData;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.export.ExportJobResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.export.ExportRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.*;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ExportService {

    private final ExportJobRepository exportJobRepository;
    private final ExportConfigRepository exportConfigRepository;
    private final ProjectRepository projectRepository;
    private final AnnotationRepository annotationRepository;
    private final DataItemRepository dataItemRepository;
    private final ReviewRepository reviewRepository;
    private final LabelSchemaRepository labelSchemaRepository;
    private final LabelRepository labelRepository;
    private final AnnotationConsensusRepository consensusRepository;
    private final AnnotatorTaskRepository annotatorTaskRepository;
    private final CloudinaryService cloudinaryService;
    private final ObjectMapper objectMapper;

    @Value("${app.export.final-result-policy:FALLBACK_APPROVED}")
    private String finalResultPolicy;

    /**
     * Create export job and generate export data
     */
    @Transactional
    public ExportJobResponse createExportJob(Long projectId, ExportRequest request, User currentUser) {
        // Validate project exists
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new IllegalArgumentException("Project not found: " + projectId));

        if (project.getIsDeleted()) {
            throw new IllegalArgumentException("Cannot export deleted project");
        }

        // Create or get ExportConfig for this export
        ExportConfig exportConfig = new ExportConfig();
        exportConfig.setProject(project);
        exportConfig.setFormat(request.getFormat());
        exportConfig.setOnlyApprovedAnnotations(request.getOnlyApprovedAnnotations() != null ? request.getOnlyApprovedAnnotations() : true);
        exportConfig = exportConfigRepository.save(exportConfig);

        // Create export job
        ExportJob job = new ExportJob();
        job.setProject(project);
        job.setExportConfig(exportConfig);
        job.setStatus(ExportJobStatus.PENDING);
        job.setCreatedBy(currentUser);
        job.setCreatedAt(LocalDateTime.now());

        // Save job first
        job = exportJobRepository.save(job);

        // Generate export data asynchronously (for now, synchronous)
        try {
            job.setStatus(ExportJobStatus.RUNNING);
            exportJobRepository.save(job);

            String exportData = generateExportData(projectId, request);

            // Upload to Cloudinary
            String fileName = String.format("export_%d_%s_%d.%s", 
                projectId, 
                request.getFormat().name().toLowerCase(),
                System.currentTimeMillis(),
                getFileExtension(request.getFormat())
            );
            
            Map<String, Object> uploadResult = cloudinaryService.uploadExportFile(
                exportData, 
                fileName, 
                projectId.toString()
            );
            
            String fileUrl = (String) uploadResult.get("secure_url");
            job.setFileUrl(fileUrl);
            job.setStatus(ExportJobStatus.SUCCESS);
            job.setCompletedAt(LocalDateTime.now());

            log.info("Export job {} completed successfully for project {}, file URL: {}", 
                job.getId(), projectId, fileUrl);

        } catch (Exception e) {
            job.setStatus(ExportJobStatus.FAILED);
            job.setErrorMessage(e.getMessage());
            job.setCompletedAt(LocalDateTime.now());
            log.error("Export job {} failed for project {}: {}", job.getId(), projectId, e.getMessage(), e);
        }

        job = exportJobRepository.save(job);
        return mapToExportJobResponse(job);
    }

    /**
     * Check if user can access export job
     */
    private boolean canAccessExportJob(ExportJob job, User user) {
        // Admin can access all export jobs
        if (user.getRole() != null && "ADMIN".equalsIgnoreCase(user.getRole().getName())) {
            return true;
        }
        // Project manager can access project export jobs
        if (job.getProject().getManager() != null && job.getProject().getManager().getId().equals(user.getId())) {
            return true;
        }
        // Creator can access their own export jobs
        if (job.getCreatedBy() != null && job.getCreatedBy().getId().equals(user.getId())) {
            return true;
        }
        return false;
    }

    /**
     * Get export job by ID
     */
    @Transactional(readOnly = true)
    public ExportJobResponse getExportJob(Long jobId, Long userId) {
        ExportJob job = exportJobRepository.findById(jobId)
                .orElseThrow(() -> new IllegalArgumentException("Export job not found: " + jobId));

        User user = new User();
        user.setId(userId);
        // Note: Role information needs to be fetched from user repository in production
        // For now, we check based on userId
        if (!canAccessExportJobId(job, userId)) {
            throw new IllegalArgumentException("Not authorized to view this export job");
        }

        return mapToExportJobResponse(job);
    }

    /**
     * Check if user ID has access to export job
     */
    private boolean canAccessExportJobId(ExportJob job, Long userId) {
        // Project manager can access project export jobs
        if (job.getProject().getManager() != null && job.getProject().getManager().getId().equals(userId)) {
            return true;
        }
        // Creator can access their own export jobs
        if (job.getCreatedBy() != null && job.getCreatedBy().getId().equals(userId)) {
            return true;
        }
        return false;
    }

    /**
     * Get all export jobs for a project
     */
    @Transactional(readOnly = true)
    public List<ExportJobResponse> getExportJobsByProject(Long projectId, Long userId) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new IllegalArgumentException("Project not found: " + projectId));

        // Verify user is project manager or admin
        User projectManager = project.getManager();
        boolean isManager = projectManager != null && projectManager.getId().equals(userId);
        if (!isManager) {
            // Check if user is admin - for now just check manager permission
            // In production, this should fetch the user and check their role
            throw new IllegalArgumentException("Not authorized to view export jobs");
        }

        List<ExportJob> jobs = exportJobRepository.findByProjectIdOrderByCreatedAtDesc(projectId);
        return jobs.stream()
                .map(this::mapToExportJobResponse)
                .collect(Collectors.toList());
    }

    /**
     * Generate export data based on format
     */
    private String generateExportData(Long projectId, ExportRequest request) throws Exception {
        Boolean includeConsensus = request.getIncludeConsensus() != null ? request.getIncludeConsensus() : false;
        switch (request.getFormat()) {
            case COCO:
                return generateCOCOFormat(projectId, request.getOnlyApprovedAnnotations(), includeConsensus);
            case YOLO:
                return generateYOLOFormat(projectId, request.getOnlyApprovedAnnotations(), includeConsensus);
            case VOC:
                return generateVOCFormat(projectId, request.getOnlyApprovedAnnotations(), includeConsensus);
            case JSON:
            default:
                return generateJSONFormat(projectId, request.getOnlyApprovedAnnotations(), includeConsensus);
        }
    }

    /**
     * Generate COCO format export
     */
    private String generateCOCOFormat(Long projectId, Boolean onlyApproved, Boolean includeConsensus) throws Exception {
        Project project = projectRepository.findById(projectId).orElseThrow();

        // Get all annotations
        List<Annotation> annotations = getAnnotationsForExport(projectId, onlyApproved);

        // Resolve consensus map for finalResult-first export behavior
        Map<Long, AnnotationConsensus> consensusMap = buildConsensusMapForProject(projectId);

        // Build categories from label schemas
        Map<String, Integer> labelToId = new HashMap<>();
        List<COCOExportData.CategoryData> categories = new ArrayList<>();
        int categoryId = 1;

        List<LabelSchema> labelSchemas = labelSchemaRepository.findByProjectId(projectId);
        for (LabelSchema schema : labelSchemas) {
            List<Label> labels = labelRepository.findByLabelSchemaId(schema.getId());
            for (Label label : labels) {
                String labelName = label.getLabelName();
                if (labelName != null && !labelToId.containsKey(labelName)) {
                    labelToId.put(labelName, categoryId);
                    categories.add(COCOExportData.CategoryData.builder()
                            .id(categoryId)
                            .name(labelName)
                            .supercategory("object")
                            .build());
                    categoryId++;
                }
            }
        }

        // Build images and annotations
        Map<Long, COCOExportData.ImageData> imageMap = new HashMap<>();
        List<COCOExportData.AnnotationData> cocoAnnotations = new ArrayList<>();
        long annotationId = 1;

        for (Annotation annotation : annotations) {
            DataItem dataItem = annotation.getDataItem();

            // Add image if not already added
            if (!imageMap.containsKey(dataItem.getId())) {
                Map<String, Object> imageMetadata = new HashMap<>();
                if (dataItem.getMetadata() != null) {
                    imageMetadata.putAll(dataItem.getMetadata());
                }
                
                // Add consensus info if available
                if (consensusMap.containsKey(dataItem.getId())) {
                    AnnotationConsensus consensus = consensusMap.get(dataItem.getId());
                    imageMetadata.put("consensus", Map.of(
                            "approveRate", consensus.getApproveRate() != null ? consensus.getApproveRate() : 0,
                            "isAccepted", consensus.getIsAccepted() != null ? consensus.getIsAccepted() : false,
                            "decidedAt", consensus.getDecidedAt() != null ? consensus.getDecidedAt().toString() : ""
                    ));
                }
                
                imageMap.put(dataItem.getId(), COCOExportData.ImageData.builder()
                        .id(dataItem.getId())
                        .fileName(dataItem.getFileName())
                        .url(dataItem.getFileUrl())
                        .width(getImageWidth(dataItem))
                        .height(getImageHeight(dataItem))
                        .metadata(imageMetadata)
                        .build());
            }

            // Parse annotation result data
            Map<String, Object> resultData = resolveExportResultData(annotation, consensusMap);
            if (resultData == null || resultData.isEmpty()) {
                continue;
            }

            String type = (String) resultData.get("type");
            if ("bounding_box".equals(type)) {
                // Handle single bounding box
                addCOCOAnnotation(cocoAnnotations, annotationId++, dataItem.getId(), 
                        resultData, labelToId);
            } else if (resultData.containsKey("boxes")) {
                // Handle multiple bounding boxes
                @SuppressWarnings("unchecked")
                List<Map<String, Object>> boxes = (List<Map<String, Object>>) resultData.get("boxes");
                for (Map<String, Object> box : boxes) {
                    addCOCOAnnotation(cocoAnnotations, annotationId++, dataItem.getId(), 
                            box, labelToId);
                }
            }
        }

        // Build final COCO structure
        COCOExportData cocoData = COCOExportData.builder()
                .info(COCOExportData.InfoData.builder()
                        .description(project.getName() + " - " + project.getDescription())
                        .version("1.0")
                        .year(LocalDateTime.now().getYear())
                        .contributor(project.getManager().getFullName())
                        .dateCreated(LocalDateTime.now().toString())
                        .build())
                .images(new ArrayList<>(imageMap.values()))
                .annotations(cocoAnnotations)
                .categories(categories)
                .build();

        return objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(cocoData);
    }

    private void addCOCOAnnotation(List<COCOExportData.AnnotationData> cocoAnnotations,
                                    long annotationId, Long imageId,
                                    Map<String, Object> boxData,
                                    Map<String, Integer> labelToId) {
        String label = (String) boxData.get("label");
        Integer categoryId = labelToId.get(label);
        if (categoryId == null) {
            categoryId = 0; // Unknown category
        }

        Number xNum = (Number) boxData.get("x");
        Number yNum = (Number) boxData.get("y");
        Number widthNum = (Number) boxData.get("width");
        Number heightNum = (Number) boxData.get("height");

        if (xNum != null && yNum != null && widthNum != null && heightNum != null) {
            double x = xNum.doubleValue();
            double y = yNum.doubleValue();
            double width = widthNum.doubleValue();
            double height = heightNum.doubleValue();

            cocoAnnotations.add(COCOExportData.AnnotationData.builder()
                    .id(annotationId)
                    .imageId(imageId)
                    .categoryId(categoryId)
                    .bbox(Arrays.asList(x, y, width, height))
                    .area(width * height)
                    .segmentation(new ArrayList<>())
                    .iscrowd(0)
                    .build());
        }
    }

    /**
     * Generate YOLO format export
     */
    private String generateYOLOFormat(Long projectId, Boolean onlyApproved, Boolean includeConsensus) throws Exception {
        // YOLO format: class_id center_x center_y width height (all normalized 0-1)
        List<Annotation> annotations = getAnnotationsForExport(projectId, onlyApproved);

        // Resolve consensus map for finalResult-first export behavior
        Map<Long, AnnotationConsensus> consensusMap = buildConsensusMapForProject(projectId);

        Map<String, List<String>> yoloData = new HashMap<>();
        StringBuilder classes = new StringBuilder();
        Map<String, Integer> labelToId = buildLabelMap(projectId);

        // Write classes.txt
        labelToId.entrySet().stream()
                .sorted(Map.Entry.comparingByValue())
                .forEach(entry -> classes.append(entry.getKey()).append("\n"));

        for (Annotation annotation : annotations) {
            DataItem dataItem = annotation.getDataItem();
            Map<String, Object> resultData = resolveExportResultData(annotation, consensusMap);

            if (resultData == null) continue;

            int imageWidth = getImageWidth(dataItem);
            int imageHeight = getImageHeight(dataItem);

            List<String> lines = yoloData.computeIfAbsent(dataItem.getFileName(), k -> new ArrayList<>());

            if ("bounding_box".equals(resultData.get("type"))) {
                String yoloLine = convertToYOLOLine(resultData, labelToId, imageWidth, imageHeight);
                if (yoloLine != null) {
                    lines.add(yoloLine);
                }
            }
        }

        // Build output
        Map<String, Object> output = new HashMap<>();
        output.put("format", "YOLO");
        output.put("classes", classes.toString());
        output.put("annotations", yoloData);
        
        // Add consensus summary if available
        if (!consensusMap.isEmpty()) {
            Map<String, Object> consensusSummary = new HashMap<>();
            long acceptedCount = consensusMap.values().stream()
                    .filter(c -> c.getIsAccepted() != null && c.getIsAccepted())
                    .count();
            consensusSummary.put("totalConsensus", consensusMap.size());
            consensusSummary.put("acceptedConsensus", acceptedCount);
            consensusSummary.put("rejectedConsensus", consensusMap.size() - acceptedCount);
            output.put("consensusSummary", consensusSummary);
        }

        return objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(output);
    }

    private String convertToYOLOLine(Map<String, Object> boxData, Map<String, Integer> labelToId,
                                      int imageWidth, int imageHeight) {
        String label = (String) boxData.get("label");
        Integer classId = labelToId.get(label);
        if (classId == null) return null;

        Number xNum = (Number) boxData.get("x");
        Number yNum = (Number) boxData.get("y");
        Number widthNum = (Number) boxData.get("width");
        Number heightNum = (Number) boxData.get("height");

        if (xNum == null || yNum == null || widthNum == null || heightNum == null) return null;

        double x = xNum.doubleValue();
        double y = yNum.doubleValue();
        double width = widthNum.doubleValue();
        double height = heightNum.doubleValue();

        // Convert to YOLO format (normalized center coordinates)
        double centerX = (x + width / 2.0) / imageWidth;
        double centerY = (y + height / 2.0) / imageHeight;
        double normWidth = width / imageWidth;
        double normHeight = height / imageHeight;

        return String.format("%d %.6f %.6f %.6f %.6f", classId, centerX, centerY, normWidth, normHeight);
    }

    /**
     * Generate Pascal VOC XML format export
     */
    private String generateVOCFormat(Long projectId, Boolean onlyApproved, Boolean includeConsensus) throws Exception {
        List<Annotation> annotations = getAnnotationsForExport(projectId, onlyApproved);
        Map<Long, AnnotationConsensus> consensusMap = buildConsensusMapForProject(projectId);

        StringBuilder xmlBuilder = new StringBuilder();
        xmlBuilder.append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
        xmlBuilder.append("<annotation>\n");
        xmlBuilder.append("  <format>PASCAL VOC</format>\n");
        xmlBuilder.append("  <images>\n");

        // Group annotations by data item
        Map<Long, List<Annotation>> annotationsByDataItem = new HashMap<>();
        for (Annotation annotation : annotations) {
            annotationsByDataItem.computeIfAbsent(annotation.getDataItem().getId(), k -> new ArrayList<>())
                    .add(annotation);
        }

        for (Map.Entry<Long, List<Annotation>> entry : annotationsByDataItem.entrySet()) {
            Long dataItemId = entry.getKey();
            List<Annotation> dataItemAnnotations = entry.getValue();

            if (dataItemAnnotations.isEmpty()) continue;

            DataItem dataItem = dataItemAnnotations.get(0).getDataItem();
            xmlBuilder.append("    <image>\n");
            xmlBuilder.append(String.format("      <filename>%s</filename>\n", escapeXml(dataItem.getFileName())));
            xmlBuilder.append(String.format("      <url>%s</url>\n", escapeXml(dataItem.getFileUrl())));
            xmlBuilder.append(String.format("      <size>\n"));
            xmlBuilder.append(String.format("        <width>%d</width>\n", getImageWidth(dataItem)));
            xmlBuilder.append(String.format("        <height>%d</height>\n", getImageHeight(dataItem)));
            xmlBuilder.append(String.format("      </size>\n"));

            // Add objects (bounding boxes)
            for (Annotation annotation : dataItemAnnotations) {
                Map<String, Object> resultData = resolveExportResultData(annotation, consensusMap);
                if (resultData == null || resultData.isEmpty()) continue;

                if ("bounding_box".equals(resultData.get("type"))) {
                    appendVOCObject(xmlBuilder, resultData);
                }
            }

            xmlBuilder.append("    </image>\n");
        }

        xmlBuilder.append("  </images>\n");
        xmlBuilder.append("</annotation>");

        return xmlBuilder.toString();
    }

    /**
     * Append single VOC object (bounding box) to XML
     */
    private void appendVOCObject(StringBuilder xmlBuilder, Map<String, Object> boxData) {
        String label = (String) boxData.get("label");
        Number xNum = (Number) boxData.get("x");
        Number yNum = (Number) boxData.get("y");
        Number widthNum = (Number) boxData.get("width");
        Number heightNum = (Number) boxData.get("height");

        if (xNum == null || yNum == null || widthNum == null || heightNum == null) return;

        double x = xNum.doubleValue();
        double y = yNum.doubleValue();
        double width = widthNum.doubleValue();
        double height = heightNum.doubleValue();
        int xmin = (int) x;
        int ymin = (int) y;
        int xmax = (int) (x + width);
        int ymax = (int) (y + height);

        xmlBuilder.append("      <object>\n");
        xmlBuilder.append(String.format("        <name>%s</name>\n", escapeXml(label)));
        xmlBuilder.append("        <bndbox>\n");
        xmlBuilder.append(String.format("          <xmin>%d</xmin>\n", xmin));
        xmlBuilder.append(String.format("          <ymin>%d</ymin>\n", ymin));
        xmlBuilder.append(String.format("          <xmax>%d</xmax>\n", xmax));
        xmlBuilder.append(String.format("          <ymax>%d</ymax>\n", ymax));
        xmlBuilder.append("        </bndbox>\n");
        xmlBuilder.append("      </object>\n");
    }

    /**
     * Escape special XML characters
     */
    private String escapeXml(String text) {
        if (text == null) return "";
        return text.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&apos;");
    }

    /**
     * Generate raw JSON format export
     */
    private String generateJSONFormat(Long projectId, Boolean onlyApproved, Boolean includeConsensus) throws Exception {
        Project project = projectRepository.findById(projectId).orElseThrow();
        List<Annotation> annotations = getAnnotationsForExport(projectId, onlyApproved);

        // Resolve consensus map for finalResult-first export behavior
        Map<Long, AnnotationConsensus> consensusMap = buildConsensusMapForProject(projectId);
        List<Map<String, Object>> consensusList = new ArrayList<>();
        if (includeConsensus != null && includeConsensus) {
            List<AnnotationConsensus> consensusData = new ArrayList<>(consensusMap.values());
            
            // Build consensus list for export
            for (AnnotationConsensus consensus : consensusData) {
                Map<String, Object> consensusItem = new HashMap<>();
                consensusItem.put("id", consensus.getId());
                consensusItem.put("dataItemId", consensus.getDataItem().getId());
                consensusItem.put("dataItemFileName", consensus.getDataItem().getFileName());
                consensusItem.put("taskId", consensus.getAnnotatorTask().getId());
                consensusItem.put("finalResult", consensus.getFinalResult());
                consensusItem.put("approveRate", consensus.getApproveRate());
                consensusItem.put("isAccepted", consensus.getIsAccepted());
                consensusItem.put("decidedAt", consensus.getDecidedAt());
                consensusList.add(consensusItem);
            }
        }

        Map<String, Object> exportData = new HashMap<>();
        exportData.put("project", Map.of(
                "id", project.getId(),
                "name", project.getName(),
                "description", project.getDescription(),
                "status", project.getStatus()
        ));

        List<Map<String, Object>> annotationsList = annotations.stream()
                .map(ann -> {
                    DataItem dataItem = ann.getDataItem();
                    Map<String, Object> annData = new HashMap<>();
                    annData.put("annotationId", ann.getId());
                    annData.put("dataItemId", dataItem.getId());
                    annData.put("fileName", dataItem.getFileName());
                    annData.put("fileUrl", dataItem.getFileUrl());
                    annData.put("resultData", resolveExportResultData(ann, consensusMap));
                    annData.put("timeSpentSeconds", ann.getTimeSpentSeconds());
                    annData.put("annotatorId", ann.getAnnotator().getId());
                    annData.put("annotatorName", ann.getAnnotator().getFullName());
                    annData.put("createdAt", ann.getCreatedAt());
                    
                    // Add review status if available
                    List<Review> reviews = reviewRepository.findByAnnotationId(ann.getId());
                    if (!reviews.isEmpty()) {
                        Review latestReview = reviews.get(reviews.size() - 1);
                        annData.put("reviewStatus", latestReview.getStatus());
                        annData.put("reviewComment", latestReview.getComment());
                    }
                    
                    // Add consensus info if available
                    if (consensusMap.containsKey(dataItem.getId())) {
                        AnnotationConsensus consensus = consensusMap.get(dataItem.getId());
                        Map<String, Object> consensusInfo = new HashMap<>();
                        consensusInfo.put("approveRate", consensus.getApproveRate());
                        consensusInfo.put("isAccepted", consensus.getIsAccepted());
                        consensusInfo.put("decidedAt", consensus.getDecidedAt());
                        annData.put("consensus", consensusInfo);
                    }
                    
                    return annData;
                })
                .collect(Collectors.toList());

        exportData.put("annotations", annotationsList);
        exportData.put("totalAnnotations", annotationsList.size());
        
        // Add consensus data if included
        if (!consensusList.isEmpty()) {
            exportData.put("consensus", consensusList);
            exportData.put("totalConsensus", consensusList.size());
        }
        
        exportData.put("exportedAt", LocalDateTime.now());

        return objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(exportData);
    }

    /**
     * Get annotations for export (with optional filtering by approval status)
     */
    private List<Annotation> getAnnotationsForExport(Long projectId, Boolean onlyApproved) {
        Project project = projectRepository.findById(projectId).orElseThrow();

        // Get all data items in project datasets
        List<DataItem> dataItems = project.getDatasets().stream()
                .flatMap(dataset -> dataItemRepository.findByDatasetIdAndIsDeletedFalse(dataset.getId()).stream())
                .collect(Collectors.toList());

        // Get annotations for these data items
        List<Annotation> annotations = dataItems.stream()
                .flatMap(dataItem -> annotationRepository.findByDataItemId(dataItem.getId()).stream())
                .collect(Collectors.toList());

        // Filter by approval status if requested
        if (onlyApproved != null && onlyApproved) {
            annotations = annotations.stream()
                    .filter(ann -> {
                        List<Review> reviews = reviewRepository.findByAnnotationId(ann.getId());
                        return !reviews.isEmpty() && 
                               reviews.stream().anyMatch(r -> r.getStatus() == ReviewStatus.APPROVED);
                    })
                    .collect(Collectors.toList());
        }

        return annotations;
    }

    /**
     * Get consensus data for a project
     */
    private List<AnnotationConsensus> getConsensusForProject(Long projectId) {
        // Get all annotator tasks in project
        List<AnnotatorTask> tasks = annotatorTaskRepository.findByProjectId(projectId);
        
        // Get consensus for all tasks
        return tasks.stream()
                .flatMap(task -> consensusRepository.findByAnnotatorTaskId(task.getId()).stream())
                .collect(Collectors.toList());
    }

    private Map<Long, AnnotationConsensus> buildConsensusMapForProject(Long projectId) {
        List<AnnotationConsensus> consensusList = getConsensusForProject(projectId);

        Map<Long, AnnotationConsensus> consensusMap = new HashMap<>();
        for (AnnotationConsensus consensus : consensusList) {
            Long dataItemId = consensus.getDataItem() != null ? consensus.getDataItem().getId() : null;
            if (dataItemId == null) {
                continue;
            }

            AnnotationConsensus existing = consensusMap.get(dataItemId);
            if (existing == null) {
                consensusMap.put(dataItemId, consensus);
                continue;
            }

            LocalDateTime existingAt = existing.getDecidedAt();
            LocalDateTime currentAt = consensus.getDecidedAt();
            if (existingAt == null || (currentAt != null && currentAt.isAfter(existingAt))) {
                consensusMap.put(dataItemId, consensus);
            }
        }

        return consensusMap;
    }

    private Map<String, Object> resolveExportResultData(Annotation annotation,
            Map<Long, AnnotationConsensus> consensusMap) {
        AnnotationConsensus consensus = consensusMap.get(annotation.getDataItem().getId());
        if (consensus != null && consensus.getFinalResult() != null && !consensus.getFinalResult().isEmpty()) {
            return consensus.getFinalResult();
        }

        if ("STRICT_CONSENSUS".equalsIgnoreCase(finalResultPolicy)) {
            throw new IllegalStateException(
                    "Missing finalResult for data item " + annotation.getDataItem().getId()
                            + " under STRICT_CONSENSUS policy");
        }

        return annotation.getResultData();
    }

    /**
     * Build label to ID mapping
     */
    private Map<String, Integer> buildLabelMap(Long projectId) {
        Map<String, Integer> labelToId = new HashMap<>();
        int id = 0;

        List<LabelSchema> labelSchemas = labelSchemaRepository.findByProjectId(projectId);
        for (LabelSchema schema : labelSchemas) {
            List<Label> labels = labelRepository.findByLabelSchemaId(schema.getId());
            for (Label label : labels) {
                String labelName = label.getLabelName();
                if (labelName != null && !labelToId.containsKey(labelName)) {
                    labelToId.put(labelName, id++);
                }
            }
        }

        return labelToId;
    }

    /**
     * Get image dimensions from metadata or return defaults
     */
    private int getImageWidth(DataItem dataItem) {
        if (dataItem.getMetadata() != null && dataItem.getMetadata().containsKey("width")) {
            return ((Number) dataItem.getMetadata().get("width")).intValue();
        }
        return 1920; // Default
    }

    private int getImageHeight(DataItem dataItem) {
        if (dataItem.getMetadata() != null && dataItem.getMetadata().containsKey("height")) {
            return ((Number) dataItem.getMetadata().get("height")).intValue();
        }
        return 1080; // Default
    }

    /**
     * Get file extension based on export format
     */
    private String getFileExtension(ExportFormat format) {
        switch (format) {
            case COCO:
            case JSON:
                return "json";
            case YOLO:
                return "zip"; // YOLO needs multiple files (images + txt)
            case VOC:
                return "xml";
            default:
                return "json";
        }
    }

    /**
     * Map ExportJob entity to response DTO
     */
    private ExportJobResponse mapToExportJobResponse(ExportJob job) {
        return ExportJobResponse.builder()
                .id(job.getId())
                .projectId(job.getProject().getId())
                .projectName(job.getProject().getName())
                .format(job.getExportConfig() != null ? job.getExportConfig().getFormat() : null)
                .status(job.getStatus())
                .fileUrl(job.getFileUrl())
                .errorMessage(job.getErrorMessage())
                .createdById(job.getCreatedBy().getId())
                .createdByName(job.getCreatedBy().getFullName())
                .createdAt(job.getCreatedAt())
                .completedAt(job.getCompletedAt())
                .build();
    }
}
