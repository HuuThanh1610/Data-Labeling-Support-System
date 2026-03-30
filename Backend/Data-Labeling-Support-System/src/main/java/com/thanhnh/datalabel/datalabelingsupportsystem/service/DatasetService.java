package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.CreateDatasetRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DatasetResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.LinkDatasetResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.ReplaceDatasetResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.UnlinkDatasetResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.exception.BadRequestException;
import com.thanhnh.datalabel.datalabelingsupportsystem.exception.ResourceNotFoundException;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.AnnotatorTaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.DataItem;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Dataset;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.LabelSchema;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Project;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectMember;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectRole;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewTask;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewTaskStatus;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotationRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.AnnotatorTaskRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.DataItemRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.DatasetRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.LabelSchemaRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectMemberRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ReviewTaskRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class DatasetService {
    private final DatasetRepository datasetRepository;
    private final ProjectRepository projectRepository;
    private final DataItemRepository dataItemRepository;
    private final FileStorageService fileStorageService;
    private final CloudinaryService cloudinaryService;
    private final LabelSchemaRepository labelSchemaRepository;
    private final AnnotationRepository annotationRepository;
    private final AnnotatorTaskRepository annotatorTaskRepository;
    private final ReviewTaskRepository reviewTaskRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final NotificationService notificationService;

    @Transactional
    public DatasetResponse createDataset(Long projectId, CreateDatasetRequest request) {
        Project project = projectRepository.findByIdAndIsDeletedFalse(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + projectId));

        Dataset dataset = new Dataset();
        dataset.getProjects().add(project);
        dataset.setName(request.getName());

        Dataset savedDataset = datasetRepository.save(dataset);
        project.getDatasets().add(savedDataset);
        projectRepository.save(project);

        // Handle file uploads
        if (request.getFiles() != null && !request.getFiles().isEmpty()) {
            for (MultipartFile file : request.getFiles()) {
                if (!file.isEmpty()) {
                    try {
                        // Check if it's a ZIP file
                        if (isZipFile(file)) {
                            // Extract ZIP and create DataItems
                            extractFilesOnly(savedDataset, file);
                        } else {
                            // Single file upload and create DataItem
                            saveFileOnly(savedDataset, file);
                        }
                    } catch (IOException e) {
                        log.error("Error processing file: {}", file.getOriginalFilename(), e);
                        throw new RuntimeException("Error uploading file: " + file.getOriginalFilename(), e);
                    }
                }
            }
        }

        if (project.getStatus() == com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectStatus.ACTIVE) {
            createTasksForLinkedDataset(project, savedDataset);
        }

        return mapToResponse(savedDataset);
    }

    /**
     * Extract ZIP file, upload to Cloudinary, and create DataItems immediately
     */
    private void extractFilesOnly(Dataset dataset, MultipartFile zipFile) throws IOException {
        log.info("Extracting ZIP file: {} for dataset: {}", zipFile.getOriginalFilename(), dataset.getId());

        // Extract ZIP file - use first project's ID if available, otherwise use
        // "independent"
        String projectFolder = dataset.getProjects().isEmpty()
                ? "independent"
                : dataset.getProjects().iterator().next().getId().toString();

        // Extract ZIP file to temporary location
        List<String> extractedFilePaths = fileStorageService.extractZipFile(
                zipFile,
                projectFolder,
                dataset.getId().toString());

        // Upload each extracted file to Cloudinary and create DataItem
        int createdCount = 0;
        for (String filePath : extractedFilePaths) {
            try {
                java.io.File file = new java.io.File(fileStorageService.getUploadDir(), filePath);
                if (file.exists()) {
                    Map<String, Object> uploadResult = cloudinaryService.uploadFile(file, projectFolder,
                            dataset.getId().toString());

                    // Create DataItem immediately
                    DataItem dataItem = new DataItem();
                    dataItem.setDataset(dataset);
                    dataItem.setFileName(file.getName());
                    dataItem.setFileUrl((String) uploadResult.get("secure_url"));
                    dataItem.setCloudinaryPublicId((String) uploadResult.get("public_id"));

                    // Add metadata
                    Map<String, Object> metadata = new HashMap<>();
                    metadata.put("source", "cloudinary");
                    metadata.put("uploadedAt", System.currentTimeMillis());
                    metadata.put("format", uploadResult.get("format"));
                    metadata.put("width", uploadResult.get("width"));
                    metadata.put("height", uploadResult.get("height"));
                    dataItem.setMetadata(metadata);

                    dataItemRepository.save(dataItem);
                    createdCount++;
                    log.debug("Created DataItem from ZIP: {}", file.getName());
                }
            } catch (Exception e) {
                log.error("Error uploading extracted file to Cloudinary: {}", filePath, e);
            }
        }

        // Clean up local files after uploading to Cloudinary
        fileStorageService.deleteDatasetFiles(projectFolder, dataset.getId().toString());

        log.info("Uploaded {} files from ZIP to Cloudinary and created {} DataItems", extractedFilePaths.size(),
                createdCount);
    }

    /**
     * Upload single file to Cloudinary and create DataItem immediately
     */
    private void saveFileOnly(Dataset dataset, MultipartFile file) throws IOException {
        log.info("Uploading single file to Cloudinary: {} for dataset: {}", file.getOriginalFilename(),
                dataset.getId());

        // Upload file to Cloudinary - use first project's ID if available, otherwise
        // use "independent"
        String projectFolder = dataset.getProjects().isEmpty()
                ? "independent"
                : dataset.getProjects().iterator().next().getId().toString();

        Map<String, Object> uploadResult = cloudinaryService.uploadFile(file, projectFolder,
                dataset.getId().toString());

        // Create DataItem immediately
        DataItem dataItem = new DataItem();
        dataItem.setDataset(dataset);
        dataItem.setFileName(file.getOriginalFilename());
        dataItem.setFileUrl((String) uploadResult.get("secure_url"));
        dataItem.setCloudinaryPublicId((String) uploadResult.get("public_id"));

        // Add metadata
        Map<String, Object> metadata = new HashMap<>();
        metadata.put("source", "cloudinary");
        metadata.put("uploadedAt", System.currentTimeMillis());
        metadata.put("format", uploadResult.get("format"));
        metadata.put("width", uploadResult.get("width"));
        metadata.put("height", uploadResult.get("height"));
        dataItem.setMetadata(metadata);

        dataItemRepository.save(dataItem);

        log.info("Uploaded file to Cloudinary and created DataItem: {}", file.getOriginalFilename());
    }

    @Transactional(readOnly = true)
    public List<DatasetResponse> getDatasetsByProject(Long projectId) {
        return datasetRepository.findByProjectIdAndIsDeletedFalse(projectId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public DatasetResponse getDatasetById(Long id) {
        Dataset dataset = datasetRepository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new ResourceNotFoundException("Dataset not found with id: " + id));
        return mapToResponse(dataset);
    }

    @Transactional(readOnly = true)
    public List<com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DataItemResponse> getDataItemsByDataset(
            Long datasetId) {
        return dataItemRepository.findByDatasetIdAndIsDeletedFalse(datasetId)
                .stream()
                .map(this::mapDataItemToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Get files from storage (for datasets where DataItems haven't been created
     * yet)
     * This is useful after upload but before annotation task starts
     */
    @Transactional(readOnly = true)
    public List<com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DataItemResponse> getDatasetFiles(
            Long datasetId) {
        Dataset dataset = datasetRepository.findByIdAndIsDeletedFalse(datasetId)
                .orElseThrow(() -> new ResourceNotFoundException("Dataset not found with id: " + datasetId));

        // First try to get DataItems if they exist
        List<DataItem> existingItems = dataItemRepository.findByDatasetIdAndIsDeletedFalse(datasetId);
        if (!existingItems.isEmpty()) {
            return existingItems.stream()
                    .map(this::mapDataItemToResponse)
                    .collect(Collectors.toList());
        }

        // If no DataItems exist, fetch from Cloudinary
        String projectFolder = dataset.getProjects().isEmpty()
                ? "independent"
                : dataset.getProjects().iterator().next().getId().toString();

        try {
            List<Map<String, Object>> cloudinaryFiles = cloudinaryService.listDatasetFiles(
                    projectFolder,
                    dataset.getId().toString());

            // Convert Cloudinary files to DataItemResponse (without DB records)
            return cloudinaryFiles.stream()
                    .map(fileInfo -> {
                        String publicId = (String) fileInfo.get("public_id");
                        String secureUrl = (String) fileInfo.get("secure_url");
                        String fileName = publicId.substring(publicId.lastIndexOf("/") + 1);

                        return new com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DataItemResponse(
                                null, // No ID yet (not in database)
                                datasetId,
                                fileName,
                                secureUrl,
                                Map.of(
                                        "source", "cloudinary_scan",
                                        "note", "DataItem not yet created",
                                        "public_id", publicId));
                    })
                    .collect(Collectors.toList());
        } catch (Exception e) {
            log.error("Error listing files from Cloudinary for dataset {}", datasetId, e);
            throw new RuntimeException("Error retrieving dataset files: " + datasetId, e);
        }
    }

    @Transactional
    public DatasetResponse uploadFilesToDataset(Long datasetId, List<MultipartFile> files) {
        Dataset dataset = datasetRepository.findByIdAndIsDeletedFalse(datasetId)
                .orElseThrow(() -> new ResourceNotFoundException("Dataset not found with id: " + datasetId));

        log.info("=== uploadFilesToDataset called ===");
        log.info("Dataset ID: {}", datasetId);
        log.info("Files parameter is null? {}", files == null);
        if (files != null) {
            log.info("Files count: {}", files.size());
            for (int i = 0; i < files.size(); i++) {
                MultipartFile f = files.get(i);
                log.info("File[{}]: name={}, size={}, isEmpty={}",
                        i, f.getOriginalFilename(), f.getSize(), f.isEmpty());
            }
        }

        if (files != null && !files.isEmpty()) {
            for (MultipartFile file : files) {
                if (!file.isEmpty()) {
                    try {
                        // Check if it's a ZIP file
                        if (isZipFile(file)) {
                            // Extract ZIP and create DataItems
                            extractFilesOnly(dataset, file);
                        } else {
                            // Single file upload and create DataItem
                            saveFileOnly(dataset, file);
                        }
                    } catch (IOException e) {
                        log.error("Error processing file: {}", file.getOriginalFilename(), e);
                        throw new RuntimeException("Error uploading file: " + file.getOriginalFilename(), e);
                    }
                }
            }
        }

        return mapToResponse(dataset);
    }

    @Transactional
    public DatasetResponse replaceDatasetFiles(Long datasetId, List<MultipartFile> files) {
        Dataset dataset = datasetRepository.findByIdAndIsDeletedFalse(datasetId)
                .orElseThrow(() -> new ResourceNotFoundException("Dataset not found with id: " + datasetId));

        log.info("Replacing files for dataset: {}", datasetId);

        if (files == null || files.isEmpty()) {
            throw new BadRequestException("No files provided for replacement");
        }

        // Delete all old data items and their files from Cloudinary
        List<DataItem> oldDataItems = dataItemRepository.findByDatasetIdAndIsDeletedFalse(datasetId);

        for (DataItem item : oldDataItems) {
            if (item.getCloudinaryPublicId() != null) {
                try {
                    cloudinaryService.deleteFile(item.getCloudinaryPublicId());
                } catch (Exception e) {
                    log.error("Error deleting file from Cloudinary: {}", item.getCloudinaryPublicId(), e);
                }
            }
        }

        oldDataItems.forEach(item -> item.setIsDeleted(true));
        dataItemRepository.saveAll(oldDataItems);
        log.info("Soft deleted {} old data items and removed files from Cloudinary", oldDataItems.size());

        // Upload new files and create DataItems
        for (MultipartFile file : files) {
            try {
                if (isZipFile(file)) {
                    log.info("Processing ZIP file: {}", file.getOriginalFilename());
                    extractFilesOnly(dataset, file);
                } else {
                    log.info("Processing single file: {}", file.getOriginalFilename());
                    saveFileOnly(dataset, file);
                }
            } catch (Exception e) {
                log.error("Failed to process file: {}", file.getOriginalFilename(), e);
                throw new RuntimeException("Failed to process file: " + file.getOriginalFilename(), e);
            }
        }

        log.info("Successfully replaced files for dataset: {}", datasetId);
        return mapToResponse(dataset);
    }

    @Transactional
    public void deleteDataset(Long id) {
        Dataset dataset = datasetRepository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new ResourceNotFoundException("Dataset not found with id: " + id));

        // Dataset CRUD flow should not trigger task lifecycle changes.
        // If dataset is already linked to projects, force callers to use project-dataset
        // lifecycle APIs (unlink/replace/update project datasets) where task rules apply.
        if (!dataset.getProjects().isEmpty()) {
            throw new BadRequestException(
                    "Dataset is linked to one or more projects. Use project dataset lifecycle APIs (unlink/replace) to manage task impacts.");
        }

        // Soft delete dataset
        dataset.setIsDeleted(true);
        datasetRepository.save(dataset);

        // Soft delete all data items and delete files from Cloudinary
        List<DataItem> dataItems = dataItemRepository.findByDatasetIdAndIsDeletedFalse(id);

        for (DataItem item : dataItems) {
            if (item.getCloudinaryPublicId() != null) {
                try {
                    cloudinaryService.deleteFile(item.getCloudinaryPublicId());
                } catch (Exception e) {
                    log.error("Error deleting file from Cloudinary: {}", item.getCloudinaryPublicId(), e);
                }
            }
        }

        dataItems.forEach(item -> item.setIsDeleted(true));
        dataItemRepository.saveAll(dataItems);

        log.info("Deleted dataset: {} and removed files from Cloudinary", id);
    }
    
    /**
     * Delete one or more data items from a dataset
     * - Soft delete data items
     * - Remove files from Cloudinary
     * - Validate all items belong to the dataset
     */
    @Transactional
    public com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DeleteDataItemsResponse deleteDataItems(
            Long datasetId, 
            List<Long> dataItemIds) {
        
        // Validate dataset exists
        Dataset dataset = datasetRepository.findByIdAndIsDeletedFalse(datasetId)
                .orElseThrow(() -> new ResourceNotFoundException("Dataset not found with id: " + datasetId));
        
        if (dataItemIds == null || dataItemIds.isEmpty()) {
            throw new BadRequestException("Data item IDs list cannot be empty");
        }
        
        List<Long> deletedItemIds = new ArrayList<>();
        int successCount = 0;
        
        for (Long itemId : dataItemIds) {
            try {
                // Find data item
                DataItem dataItem = dataItemRepository.findByIdAndIsDeletedFalse(itemId)
                        .orElseThrow(() -> new ResourceNotFoundException("Data item not found with id: " + itemId));
                
                // Validate item belongs to this dataset
                if (!dataItem.getDataset().getId().equals(datasetId)) {
                    throw new BadRequestException("Data item " + itemId + " does not belong to dataset " + datasetId);
                }
                
                // Delete file from Cloudinary
                if (dataItem.getCloudinaryPublicId() != null) {
                    try {
                        cloudinaryService.deleteFile(dataItem.getCloudinaryPublicId());
                        log.info("Deleted file from Cloudinary: {}", dataItem.getCloudinaryPublicId());
                    } catch (Exception e) {
                        log.error("Error deleting file from Cloudinary: {}", dataItem.getCloudinaryPublicId(), e);
                        // Continue with soft delete even if Cloudinary deletion fails
                    }
                }
                
                // Soft delete data item
                dataItem.setIsDeleted(true);
                dataItemRepository.save(dataItem);
                
                deletedItemIds.add(itemId);
                successCount++;
                
            } catch (ResourceNotFoundException | BadRequestException e) {
                log.error("Failed to delete data item {}: {}", itemId, e.getMessage());
                throw e; // Re-throw validation errors
            } catch (Exception e) {
                log.error("Unexpected error deleting data item {}: {}", itemId, e.getMessage());
                throw new RuntimeException("Failed to delete data item " + itemId + ": " + e.getMessage());
            }
        }
        
        String message = String.format("Successfully deleted %d data item(s) from dataset '%s'", 
                successCount, dataset.getName());
        
        log.info("Deleted {} data item(s) from dataset {}", successCount, datasetId);
        
        return new com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DeleteDataItemsResponse(
                datasetId,
                dataset.getName(),
                successCount,
                deletedItemIds,
                message
        );
    }

    private DatasetResponse mapToResponse(Dataset dataset) {
        // Get all project IDs
        List<Long> allProjectIds = dataset.getProjects().stream()
                .filter(project -> !project.getIsDeleted())
                .map(project -> project.getId())
                .collect(Collectors.toList());

        // For backward compatibility, use the first project's ID if available
        Long projectId = allProjectIds.isEmpty() ? null : allProjectIds.get(0);

        // Get project folder for Cloudinary
        String projectFolder = dataset.getProjects().isEmpty()
                ? "independent"
                : dataset.getProjects().iterator().next().getId().toString();

        // Count images from Cloudinary
        int itemCount = 0;
        try {
            List<Map<String, Object>> files = cloudinaryService.listDatasetFiles(
                    projectFolder,
                    dataset.getId().toString());
            itemCount = files.size();
        } catch (Exception e) {
            log.warn("Error counting files from Cloudinary for dataset {}: {}", dataset.getId(), e.getMessage());
            itemCount = 0;
        }

        DatasetResponse response = new DatasetResponse();
        response.setId(dataset.getId());
        response.setProjectId(projectId);
        response.setProjectIds(allProjectIds);
        response.setName(dataset.getName());
        response.setItemCount(itemCount);

        return response;
    }

    // ========== Independent Dataset Methods ==========

    @Transactional
    public DatasetResponse createIndependentDataset(CreateDatasetRequest request) {
        Dataset dataset = new Dataset();
        // Independent dataset - no projects added to the Set
        dataset.setName(request.getName());

        Dataset savedDataset = datasetRepository.save(dataset);

        // Handle file uploads
        if (request.getFiles() != null && !request.getFiles().isEmpty()) {
            for (MultipartFile file : request.getFiles()) {
                if (!file.isEmpty()) {
                    try {
                        // For independent datasets, upload files and create DataItems
                        if (isZipFile(file)) {
                            extractFilesOnlyIndependent(savedDataset, file);
                        } else {
                            saveFileOnlyIndependent(savedDataset, file);
                        }
                    } catch (IOException e) {
                        log.error("Error processing file: {}", file.getOriginalFilename(), e);
                        throw new RuntimeException("Error uploading file: " + file.getOriginalFilename(), e);
                    }
                }
            }
        }

        log.info("Created independent dataset with id: {}", savedDataset.getId());
        return mapToResponse(savedDataset);
    }

    @Transactional(readOnly = true)
    public List<DatasetResponse> getAllDatasets() {
        return datasetRepository.findByIsDeletedFalse()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<DatasetResponse> getIndependentDatasets() {
        return datasetRepository.findByProjectIsNullAndIsDeletedFalse()
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public DatasetResponse updateDataset(Long id,
            com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.UpdateDatasetRequest request) {
        Dataset dataset = datasetRepository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new ResourceNotFoundException("Dataset not found with id: " + id));

        dataset.setName(request.getName());

        Dataset updatedDataset = datasetRepository.save(dataset);
        log.info("Updated dataset: {}", id);

        return mapToResponse(updatedDataset);
    }

    @Transactional
    public DatasetResponse attachDatasetToProject(Long datasetId, Long projectId) {
        Dataset dataset = datasetRepository.findByIdAndIsDeletedFalse(datasetId)
                .orElseThrow(() -> new ResourceNotFoundException("Dataset not found with id: " + datasetId));

        Project project = projectRepository.findByIdAndIsDeletedFalse(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + projectId));

        // Check if already attached
        if (dataset.getProjects().stream().anyMatch(p -> p.getId().equals(projectId))) {
            throw new BadRequestException("Dataset is already attached to project: " + projectId);
        }

        // Add to both sides of the relationship
        dataset.getProjects().add(project);
        project.getDatasets().add(dataset);

        Dataset updatedDataset = datasetRepository.save(dataset);
        projectRepository.save(project);

        log.info("Attached dataset {} to project {}", datasetId, projectId);

        return mapToResponse(updatedDataset);
    }

    @Transactional
    public DatasetResponse detachDatasetFromProject(Long datasetId, Long projectId) {
        Dataset dataset = datasetRepository.findByIdAndIsDeletedFalse(datasetId)
                .orElseThrow(() -> new ResourceNotFoundException("Dataset not found with id: " + datasetId));

        Project project = projectRepository.findByIdAndIsDeletedFalse(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + projectId));

        // Check if attached
        if (dataset.getProjects().stream().noneMatch(p -> p.getId().equals(projectId))) {
            throw new BadRequestException("Dataset is not attached to project: " + projectId);
        }

        // Remove from both sides of the relationship
        dataset.getProjects().removeIf(p -> p.getId().equals(projectId));
        project.getDatasets().removeIf(d -> d.getId().equals(datasetId));

        Dataset updatedDataset = datasetRepository.save(dataset);
        projectRepository.save(project);

        log.info("Detached dataset {} from project {}", datasetId, projectId);

        return mapToResponse(updatedDataset);
    }

    @Transactional
    public DatasetResponse uploadFilesToIndependentDataset(Long datasetId, List<MultipartFile> files) {
        Dataset dataset = datasetRepository.findByIdAndIsDeletedFalse(datasetId)
                .orElseThrow(() -> new ResourceNotFoundException("Dataset not found with id: " + datasetId));

        if (!dataset.getProjects().isEmpty()) {
            throw new BadRequestException(
                    "This dataset is attached to a project. Use project-specific upload endpoint.");
        }

        log.info("=== uploadFilesToIndependentDataset called ===");
        log.info("Dataset ID: {}", datasetId);

        if (files != null && !files.isEmpty()) {
            for (MultipartFile file : files) {
                if (!file.isEmpty()) {
                    try {
                        if (isZipFile(file)) {
                            extractFilesOnlyIndependent(dataset, file);
                        } else {
                            saveFileOnlyIndependent(dataset, file);
                        }
                    } catch (IOException e) {
                        log.error("Error processing file: {}", file.getOriginalFilename(), e);
                        throw new RuntimeException("Error uploading file: " + file.getOriginalFilename(), e);
                    }
                }
            }
        }

        return mapToResponse(dataset);
    }

    /**
     * Extract ZIP file for independent dataset, upload to Cloudinary, and create
     * DataItems immediately
     */
    private void extractFilesOnlyIndependent(Dataset dataset, MultipartFile zipFile) throws IOException {
        log.info("Extracting ZIP file: {} for independent dataset: {}", zipFile.getOriginalFilename(), dataset.getId());

        // Extract ZIP file to temporary location
        List<String> extractedFilePaths = fileStorageService.extractZipFile(
                zipFile,
                "independent",
                dataset.getId().toString());

        // Upload each extracted file to Cloudinary and create DataItem
        int createdCount = 0;
        for (String filePath : extractedFilePaths) {
            try {
                java.io.File file = new java.io.File(fileStorageService.getUploadDir(), filePath);
                if (file.exists()) {
                    Map<String, Object> uploadResult = cloudinaryService.uploadFile(file, "independent",
                            dataset.getId().toString());

                    // Create DataItem immediately
                    DataItem dataItem = new DataItem();
                    dataItem.setDataset(dataset);
                    dataItem.setFileName(file.getName());
                    dataItem.setFileUrl((String) uploadResult.get("secure_url"));
                    dataItem.setCloudinaryPublicId((String) uploadResult.get("public_id"));

                    // Add metadata
                    Map<String, Object> metadata = new HashMap<>();
                    metadata.put("source", "cloudinary");
                    metadata.put("uploadedAt", System.currentTimeMillis());
                    metadata.put("format", uploadResult.get("format"));
                    metadata.put("width", uploadResult.get("width"));
                    metadata.put("height", uploadResult.get("height"));
                    dataItem.setMetadata(metadata);

                    dataItemRepository.save(dataItem);
                    createdCount++;
                    log.debug("Created DataItem from ZIP: {}", file.getName());
                }
            } catch (Exception e) {
                log.error("Error uploading extracted file to Cloudinary: {}", filePath, e);
            }
        }

        // Clean up local files after uploading to Cloudinary
        fileStorageService.deleteDatasetFiles("independent", dataset.getId().toString());

        log.info("Uploaded {} files from ZIP to Cloudinary and created {} DataItems", extractedFilePaths.size(),
                createdCount);
    }

    /**
     * Upload single file for independent dataset to Cloudinary and create DataItem
     * immediately
     */
    private void saveFileOnlyIndependent(Dataset dataset, MultipartFile file) throws IOException {
        log.info("Uploading single file to Cloudinary: {} for independent dataset: {}", file.getOriginalFilename(),
                dataset.getId());

        // For independent datasets, use "independent" as the project folder
        Map<String, Object> uploadResult = cloudinaryService.uploadFile(file, "independent",
                dataset.getId().toString());

        // Create DataItem immediately
        DataItem dataItem = new DataItem();
        dataItem.setDataset(dataset);
        dataItem.setFileName(file.getOriginalFilename());
        dataItem.setFileUrl((String) uploadResult.get("secure_url"));
        dataItem.setCloudinaryPublicId((String) uploadResult.get("public_id"));

        // Add metadata
        Map<String, Object> metadata = new HashMap<>();
        metadata.put("source", "cloudinary");
        metadata.put("uploadedAt", System.currentTimeMillis());
        metadata.put("format", uploadResult.get("format"));
        metadata.put("width", uploadResult.get("width"));
        metadata.put("height", uploadResult.get("height"));
        dataItem.setMetadata(metadata);

        dataItemRepository.save(dataItem);

        log.info("Uploaded file to Cloudinary and created DataItem: {}", file.getOriginalFilename());
    }

    /**
     * Initialize DataItems from existing files in Cloudinary (for backward
     * compatibility)
     * This is called when an annotation task is created for a dataset
     * NOTE: DataItems are now created automatically during file upload,
     * so this method will skip if DataItems already exist
     * 
     * @param datasetId The dataset ID
     */
    @Transactional
    public void initializeDataItemsFromFiles(Long datasetId) {
        Dataset dataset = datasetRepository.findByIdAndIsDeletedFalse(datasetId)
                .orElseThrow(() -> new ResourceNotFoundException("Dataset not found with id: " + datasetId));

        // Check if DataItems already exist (created during upload)
        List<DataItem> existingItems = dataItemRepository.findByDatasetIdAndIsDeletedFalse(datasetId);
        if (!existingItems.isEmpty()) {
            log.info("DataItems already exist for dataset {}, skipping initialization", datasetId);
            return;
        }

        // Get project folder
        String projectFolder = dataset.getProjects().isEmpty()
                ? "independent"
                : dataset.getProjects().iterator().next().getId().toString();

        try {
            // List all files from Cloudinary
            List<Map<String, Object>> cloudinaryFiles = cloudinaryService.listDatasetFiles(
                    projectFolder,
                    dataset.getId().toString());

            if (cloudinaryFiles.isEmpty()) {
                log.warn("No files found in Cloudinary for dataset {}", datasetId);
                return;
            }

            log.info("Initializing {} DataItems from Cloudinary for dataset {}", cloudinaryFiles.size(), datasetId);

            // Create DataItems for each file from Cloudinary
            for (Map<String, Object> fileInfo : cloudinaryFiles) {
                String publicId = (String) fileInfo.get("public_id");
                String secureUrl = (String) fileInfo.get("secure_url");
                String fileName = publicId.substring(publicId.lastIndexOf("/") + 1);

                DataItem dataItem = new DataItem();
                dataItem.setDataset(dataset);
                dataItem.setFileName(fileName);
                dataItem.setFileUrl(secureUrl);
                dataItem.setCloudinaryPublicId(publicId);

                // Add metadata
                Map<String, Object> metadata = new HashMap<>();
                metadata.put("source", "cloudinary");
                metadata.put("initializedAt", System.currentTimeMillis());
                metadata.put("format", fileInfo.get("format"));
                metadata.put("width", fileInfo.get("width"));
                metadata.put("height", fileInfo.get("height"));
                dataItem.setMetadata(metadata);

                dataItemRepository.save(dataItem);
                log.debug("Created DataItem from Cloudinary: {}", fileName);
            }

            log.info("Successfully initialized {} DataItems from Cloudinary for dataset {}", cloudinaryFiles.size(),
                    datasetId);

        } catch (Exception e) {
            log.error("Error listing files from Cloudinary for dataset {}", datasetId, e);
            throw new RuntimeException("Error initializing DataItems for dataset: " + datasetId, e);
        }
    }

    private boolean isZipFile(MultipartFile file) {
        if (file == null || file.getOriginalFilename() == null) {
            return false;
        }
        String filename = file.getOriginalFilename().toLowerCase();
        return filename.endsWith(".zip");
    }

    /**
     * Auto-create annotation task for new dataset if project has label schema
     * TODO: Remove or rewrite with AnnotatorTask when implementing new task flow
     */
    /*
     * private void autoCreateTaskForDataset(Project project, Dataset dataset) {
     * // Find label schema for this project
     * List<LabelSchema> labelSchemas =
     * labelSchemaRepository.findByProjectId(project.getId());
     * 
     * if (!labelSchemas.isEmpty()) {
     * // Create tasks for ALL label schemas (not just one)
     * int createdCount = 0;
     * for (LabelSchema labelSchema : labelSchemas) {
     * // Check if task already exists for this dataset and label schema combination
     * List<AnnotatorTask> existingTasks = annotatorTaskRepository
     * .findByDatasetIdAndLabelSchemaId(dataset.getId(), labelSchema.getId());
     * 
     * if (existingTasks.isEmpty()) {
     * // Create new task
     * AnnotatorTask task = new AnnotatorTask();
     * task.setProject(project);
     * task.setDataset(dataset);
     * task.setLabelSchema(labelSchema);
     * task.setStatus(TaskStatus.ASSIGNED);
     * task.setDueDate(null); // Can be set later via update
     * 
     * annotatorTaskRepository.save(task);
     * createdCount++;
     * log.debug("Auto-created annotation task for dataset {} with label schema {}",
     * dataset.getId(), labelSchema.getId());
     * } else {
     * log.debug("Task already exists for dataset {} and label schema {}",
     * dataset.getId(), labelSchema.getId());
     * }
     * }
     * if (createdCount > 0) {
     * log.
     * info("Auto-created {} annotation task(s) for dataset {} with {} label schema(s)"
     * ,
     * createdCount, dataset.getId(), labelSchemas.size());
     * }
     * } else {
     * log.debug("No label schema found for project {}, skipping auto-create task",
     * project.getId());
     * }
     * }
     */

    private com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DataItemResponse mapDataItemToResponse(
            DataItem dataItem) {
        return new com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DataItemResponse(
                dataItem.getId(),
                dataItem.getDataset().getId(),
                dataItem.getFileName(),
                dataItem.getFileUrl(),
                dataItem.getMetadata());
    }

    // ========== Dataset Lifecycle Management ==========

    /**
     * Link an existing dataset to a project and auto-create annotation tasks
     */
    @Transactional
    public LinkDatasetResponse linkDatasetToProject(Long projectId, Long datasetId, LocalDateTime endDate) {
        Project project = projectRepository.findByIdAndIsDeletedFalse(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + projectId));

        Dataset dataset = datasetRepository.findByIdAndIsDeletedFalse(datasetId)
                .orElseThrow(() -> new ResourceNotFoundException("Dataset not found with id: " + datasetId));

        // Check if already linked
        if (dataset.getProjects().stream().anyMatch(p -> p.getId().equals(projectId))) {
            throw new BadRequestException("Dataset " + datasetId + " is already linked to project " + projectId);
        }

        // Add to both sides of the relationship
        dataset.getProjects().add(project);
        project.getDatasets().add(dataset);

        datasetRepository.save(dataset);
        projectRepository.save(project);

        log.info("Linked dataset {} to project {}", datasetId, projectId);

        java.util.List<Long> createdTaskIds = new java.util.ArrayList<>();
        if (project.getStatus() == com.thanhnh.datalabel.datalabelingsupportsystem.model.ProjectStatus.ACTIVE) {
            createdTaskIds = createTasksForLinkedDataset(project, dataset);
            if (!createdTaskIds.isEmpty()) {
                notificationService.notifyTasksAutoCreated(projectId, createdTaskIds.size());
            }
        }

        String message = createdTaskIds.isEmpty()
                ? "Dataset linked successfully. Tasks will be created by the project workflow."
                : "Dataset linked successfully. Created " + createdTaskIds.size() + " new task(s).";

        return new LinkDatasetResponse(
                projectId,
                datasetId,
                dataset.getName(),
                message,
                createdTaskIds);
    }

    /**
     * Replace a dataset in a project
     * - If task has no annotations: UPDATE task to use new dataset
     * - If task has annotations: ARCHIVE old task and CREATE new task
     */
    @Transactional
    public ReplaceDatasetResponse replaceDatasetInProject(Long projectId, Long oldDatasetId, Long newDatasetId) {
        Project project = projectRepository.findByIdAndIsDeletedFalse(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + projectId));

        Dataset oldDataset = datasetRepository.findByIdAndIsDeletedFalse(oldDatasetId)
                .orElseThrow(() -> new ResourceNotFoundException("Old dataset not found with id: " + oldDatasetId));

        Dataset newDataset = datasetRepository.findByIdAndIsDeletedFalse(newDatasetId)
                .orElseThrow(() -> new ResourceNotFoundException("New dataset not found with id: " + newDatasetId));

        // Check if old dataset is linked to project
        if (oldDataset.getProjects().stream().noneMatch(p -> p.getId().equals(projectId))) {
            throw new BadRequestException("Old dataset " + oldDatasetId + " is not linked to project " + projectId);
        }

        // Check if new dataset is already linked to project
        if (newDataset.getProjects().stream().anyMatch(p -> p.getId().equals(projectId))) {
            throw new BadRequestException("New dataset " + newDatasetId + " is already linked to project " + projectId);
        }

        log.info("Replacing dataset {} with {} in project {}", oldDatasetId, newDatasetId, projectId);

        java.util.List<Long> updatedTaskIds = new java.util.ArrayList<>();
        java.util.List<Long> archivedTaskIds = new java.util.ArrayList<>();
        java.util.List<Long> createdTaskIds = new java.util.ArrayList<>();

        List<AnnotatorTask> oldTasks = annotatorTaskRepository.findByDatasetId(oldDatasetId)
                .stream()
                .filter(task -> task.getProject().getId().equals(projectId))
                .collect(Collectors.toList());

        List<ProjectMember> reviewers = projectMemberRepository
                .findByProjectIdAndProjectRoleAndIsActiveTrue(projectId, ProjectRole.REVIEWER);
        TaskDateAllocation dates = calculateTaskDates(project.getStartDate(), project.getEndDate());

        for (AnnotatorTask oldTask : oldTasks) {
            if (oldTask.getStatus() == AnnotatorTaskStatus.ARCHIVED
                    || oldTask.getStatus() == AnnotatorTaskStatus.DELETED) {
                continue;
            }

            long annotationCount = annotationRepository.countByAnnotatorTaskId(oldTask.getId());
            boolean isStarted = oldTask.getStatus() != AnnotatorTaskStatus.ASSIGNED;

            if (!isStarted && annotationCount == 0) {
                oldTask.setDataset(newDataset);
                oldTask.setTaskName("Label dataset: " + newDataset.getName());
                oldTask.setDescription("Annotate all items in dataset " + newDataset.getName());
                annotatorTaskRepository.save(oldTask);
                updatedTaskIds.add(oldTask.getId());

                List<ReviewTask> reviewTasks = reviewTaskRepository.findByAnnotatorTaskId(oldTask.getId());
                for (ReviewTask reviewTask : reviewTasks) {
                    reviewTask.setTaskName("Review: " + oldTask.getTaskName());
                    reviewTask.setDescription("Review annotations by " + oldTask.getAnnotator().getUsername()
                            + " on dataset " + newDataset.getName());
                    reviewTaskRepository.save(reviewTask);
                }
            } else {
                if (oldTask.getStatus() != AnnotatorTaskStatus.ARCHIVED && oldTask.getStatus() != AnnotatorTaskStatus.DELETED) {
                    oldTask.setStatus(AnnotatorTaskStatus.ARCHIVED);
                    annotatorTaskRepository.save(oldTask);
                    archivedTaskIds.add(oldTask.getId());
                }

                List<ReviewTask> oldReviewTasks = reviewTaskRepository.findByAnnotatorTaskId(oldTask.getId());
                for (ReviewTask reviewTask : oldReviewTasks) {
                    if (reviewTask.getStatus() != ReviewTaskStatus.ARCHIVED && reviewTask.getStatus() != ReviewTaskStatus.DELETED) {
                        reviewTask.setStatus(ReviewTaskStatus.ARCHIVED);
                        reviewTaskRepository.save(reviewTask);
                    }
                }

                AnnotatorTask newTask = new AnnotatorTask();
                newTask.setProject(project);
                newTask.setAnnotator(oldTask.getAnnotator());
                newTask.setDataset(newDataset);
                newTask.setLabelSchema(oldTask.getLabelSchema());
                newTask.setTaskName("Label dataset: " + newDataset.getName());
                newTask.setDescription("Annotate all items in dataset " + newDataset.getName());
                newTask.setStatus(AnnotatorTaskStatus.ASSIGNED);
                newTask.setStartDate(dates.annotationStart);
                newTask.setDueDate(dates.annotationDue);

                AnnotatorTask savedNewTask = annotatorTaskRepository.save(newTask);
                createdTaskIds.add(savedNewTask.getId());

                for (ProjectMember reviewerMember : reviewers) {
                    ReviewTask reviewTask = new ReviewTask();
                    reviewTask.setReviewer(reviewerMember.getUser());
                    reviewTask.setAnnotatorTask(savedNewTask);
                    reviewTask.setTaskName("Review: " + savedNewTask.getTaskName());
                    reviewTask.setDescription("Review annotations by " + savedNewTask.getAnnotator().getUsername()
                            + " on dataset " + newDataset.getName());
                    reviewTask.setStatus(ReviewTaskStatus.ASSIGNED);
                    reviewTask.setStartDate(dates.reviewStart);
                    reviewTask.setDueDate(dates.reviewDue);
                    reviewTaskRepository.save(reviewTask);
                }
            }
        }

        // Update project-dataset relationships
        oldDataset.getProjects().removeIf(p -> p.getId().equals(projectId));
        project.getDatasets().removeIf(d -> d.getId().equals(oldDatasetId));

        newDataset.getProjects().add(project);
        project.getDatasets().add(newDataset);

        datasetRepository.save(oldDataset);
        datasetRepository.save(newDataset);
        projectRepository.save(project);

        String message = String.format("Dataset replaced successfully. Updated: %d, Archived: %d, Created: %d task(s).",
                updatedTaskIds.size(), archivedTaskIds.size(), createdTaskIds.size());

        return new ReplaceDatasetResponse(
                projectId,
                oldDatasetId,
                oldDataset.getName(),
                newDatasetId,
                newDataset.getName(),
                message,
                updatedTaskIds,
                archivedTaskIds,
                createdTaskIds);
    }

    /**
     * Unlink a dataset from a project
     * - If task has no annotations: DELETE task
     * - If task has annotations: ARCHIVE task
     */
    @Transactional
    public UnlinkDatasetResponse unlinkDatasetFromProject(Long projectId, Long datasetId) {
        Project project = projectRepository.findByIdAndIsDeletedFalse(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + projectId));

        Dataset dataset = datasetRepository.findByIdAndIsDeletedFalse(datasetId)
                .orElseThrow(() -> new ResourceNotFoundException("Dataset not found with id: " + datasetId));

        // Check if dataset is linked to project
        if (dataset.getProjects().stream().noneMatch(p -> p.getId().equals(projectId))) {
            throw new BadRequestException("Dataset " + datasetId + " is not linked to project " + projectId);
        }

        log.info("Unlinking dataset {} from project {}", datasetId, projectId);

        java.util.List<Long> deletedTaskIds = new java.util.ArrayList<>();
        java.util.List<Long> archivedTaskIds = new java.util.ArrayList<>();

        List<AnnotatorTask> tasks = annotatorTaskRepository.findByDatasetId(datasetId)
                .stream()
                .filter(task -> task.getProject().getId().equals(projectId))
                .collect(Collectors.toList());

        for (AnnotatorTask task : tasks) {
            if (task.getStatus() == AnnotatorTaskStatus.ARCHIVED || task.getStatus() == AnnotatorTaskStatus.DELETED) {
                continue;
            }

            long annotationCount = annotationRepository.countByAnnotatorTaskId(task.getId());
            boolean isStarted = task.getStatus() != AnnotatorTaskStatus.ASSIGNED;

            if (!isStarted && annotationCount == 0) {
                task.setStatus(AnnotatorTaskStatus.DELETED);
                annotatorTaskRepository.save(task);
                deletedTaskIds.add(task.getId());
            } else {
                task.setStatus(AnnotatorTaskStatus.ARCHIVED);
                annotatorTaskRepository.save(task);
                archivedTaskIds.add(task.getId());
            }

            List<ReviewTask> reviewTasks = reviewTaskRepository.findByAnnotatorTaskId(task.getId());
            for (ReviewTask reviewTask : reviewTasks) {
                if (reviewTask.getStatus() == ReviewTaskStatus.ARCHIVED || reviewTask.getStatus() == ReviewTaskStatus.DELETED) {
                    continue;
                }

                if (task.getStatus() == AnnotatorTaskStatus.DELETED
                        && (reviewTask.getStatus() == ReviewTaskStatus.ASSIGNED
                                || reviewTask.getStatus() == ReviewTaskStatus.PENDING_REVIEW)) {
                    reviewTask.setStatus(ReviewTaskStatus.DELETED);
                } else {
                    reviewTask.setStatus(ReviewTaskStatus.ARCHIVED);
                }
                reviewTaskRepository.save(reviewTask);
            }
        }

        // Update project-dataset relationships
        dataset.getProjects().removeIf(p -> p.getId().equals(projectId));
        project.getDatasets().removeIf(d -> d.getId().equals(datasetId));

        datasetRepository.save(dataset);
        projectRepository.save(project);

        String message = String.format("Dataset unlinked successfully. Deleted: %d, Archived: %d task(s).",
                deletedTaskIds.size(), archivedTaskIds.size());

        return new UnlinkDatasetResponse(
                projectId,
                datasetId,
                dataset.getName(),
                message,
                deletedTaskIds,
                archivedTaskIds);
    }

    private List<Long> createTasksForLinkedDataset(Project project, Dataset dataset) {
        List<ProjectMember> annotators = projectMemberRepository
                .findByProjectIdAndProjectRoleAndIsActiveTrue(project.getId(), ProjectRole.ANNOTATOR);
        List<ProjectMember> reviewers = projectMemberRepository
                .findByProjectIdAndProjectRoleAndIsActiveTrue(project.getId(), ProjectRole.REVIEWER);

        TaskDateAllocation dates = calculateTaskDates(project.getStartDate(), project.getEndDate());

        LabelSchema defaultSchema = labelSchemaRepository.findByProjectId(project.getId())
                .stream()
                .filter(schema -> schema.getIsActive() != null && schema.getIsActive())
                .findFirst()
                .orElse(null);

        List<Long> createdTaskIds = new ArrayList<>();
        for (ProjectMember annotatorMember : annotators) {
            boolean exists = annotatorTaskRepository.findByAnnotatorIdAndProjectId(
                    annotatorMember.getUser().getId(), project.getId())
                    .stream()
                .anyMatch(task -> task.getDataset().getId().equals(dataset.getId())
                    && task.getStatus() != AnnotatorTaskStatus.ARCHIVED
                    && task.getStatus() != AnnotatorTaskStatus.DELETED);

            if (exists) {
                continue;
            }

            AnnotatorTask task = new AnnotatorTask();
            task.setAnnotator(annotatorMember.getUser());
            task.setProject(project);
            task.setDataset(dataset);
            task.setLabelSchema(defaultSchema);
            task.setTaskName("Label dataset: " + dataset.getName());
            task.setDescription("Annotate all items in dataset " + dataset.getName());
            task.setStatus(AnnotatorTaskStatus.ASSIGNED);
            task.setStartDate(dates.annotationStart);
            task.setDueDate(dates.annotationDue);

            AnnotatorTask savedTask = annotatorTaskRepository.save(task);
            createdTaskIds.add(savedTask.getId());

            for (ProjectMember reviewerMember : reviewers) {
                ReviewTask reviewTask = new ReviewTask();
                reviewTask.setReviewer(reviewerMember.getUser());
                reviewTask.setAnnotatorTask(savedTask);
                reviewTask.setTaskName("Review: " + savedTask.getTaskName());
                reviewTask.setDescription("Review annotations by " + savedTask.getAnnotator().getUsername()
                        + " on dataset " + dataset.getName());
                reviewTask.setStatus(ReviewTaskStatus.ASSIGNED);
                reviewTask.setStartDate(dates.reviewStart);
                reviewTask.setDueDate(dates.reviewDue);
                reviewTaskRepository.save(reviewTask);
            }
        }

        return createdTaskIds;
    }

    private TaskDateAllocation calculateTaskDates(LocalDateTime projectStart, LocalDateTime projectEnd) {
        if (projectStart == null || projectEnd == null) {
            LocalDateTime now = LocalDateTime.now();
            return new TaskDateAllocation(
                    now,
                    now.plusDays(18),
                    now,
                    now.plusDays(30));
        }

        long totalDays = java.time.Duration.between(projectStart, projectEnd).toDays();
        long annotationDays = (long) (totalDays * 0.60);

        if (annotationDays < 1)
            annotationDays = 1;

        LocalDateTime annotationStart = projectStart;
        LocalDateTime annotationDue = projectStart.plusDays(annotationDays);
        LocalDateTime reviewStart = projectStart;
        LocalDateTime reviewDue = projectEnd;

        if (annotationDue.isAfter(projectEnd)) {
            annotationDue = projectEnd;
        }

        return new TaskDateAllocation(annotationStart, annotationDue, reviewStart, reviewDue);
    }

    private static class TaskDateAllocation {
        final LocalDateTime annotationStart;
        final LocalDateTime annotationDue;
        final LocalDateTime reviewStart;
        final LocalDateTime reviewDue;

        TaskDateAllocation(LocalDateTime annotationStart, LocalDateTime annotationDue,
                LocalDateTime reviewStart, LocalDateTime reviewDue) {
            this.annotationStart = annotationStart;
            this.annotationDue = annotationDue;
            this.reviewStart = reviewStart;
            this.reviewDue = reviewDue;
        }
    }
}
