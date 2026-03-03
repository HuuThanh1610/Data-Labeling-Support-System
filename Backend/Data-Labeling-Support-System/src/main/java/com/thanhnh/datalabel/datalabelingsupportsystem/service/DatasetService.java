package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.CreateDatasetRequest;
import com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DatasetResponse;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.DataItem;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Dataset;
import com.thanhnh.datalabel.datalabelingsupportsystem.model.Project;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.DataItemRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.DatasetRepository;
import com.thanhnh.datalabel.datalabelingsupportsystem.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class DatasetService {
    private final DatasetRepository datasetRepository;
    private final ProjectRepository projectRepository;
    private final DataItemRepository dataItemRepository;
    private final FileStorageService fileStorageService;
    private final CloudinaryService cloudinaryService;

    @Transactional
    public DatasetResponse createDataset(Long projectId, CreateDatasetRequest request) {
        Project project = projectRepository.findByIdAndIsDeletedFalse(projectId)
                .orElseThrow(() -> new RuntimeException("Project not found with id: " + projectId));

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
        
        return mapToResponse(savedDataset);
    }

    /**
     * Extract ZIP file, upload to Cloudinary, and create DataItems immediately
     */
    private void extractFilesOnly(Dataset dataset, MultipartFile zipFile) throws IOException {
        log.info("Extracting ZIP file: {} for dataset: {}", zipFile.getOriginalFilename(), dataset.getId());
        
        // Extract ZIP file - use first project's ID if available, otherwise use "independent"
        String projectFolder = dataset.getProjects().isEmpty() 
            ? "independent" 
            : dataset.getProjects().iterator().next().getId().toString();
        
        // Extract ZIP file to temporary location
        List<String> extractedFilePaths = fileStorageService.extractZipFile(
            zipFile, 
            projectFolder, 
            dataset.getId().toString()
        );
        
        // Upload each extracted file to Cloudinary and create DataItem
        int createdCount = 0;
        for (String filePath : extractedFilePaths) {
            try {
                java.io.File file = new java.io.File(fileStorageService.getUploadDir(), filePath);
                if (file.exists()) {
                    Map<String, Object> uploadResult = cloudinaryService.uploadFile(file, projectFolder, dataset.getId().toString());
                    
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
        
        log.info("Uploaded {} files from ZIP to Cloudinary and created {} DataItems", extractedFilePaths.size(), createdCount);
    }

    /**
     * Upload single file to Cloudinary and create DataItem immediately
     */
    private void saveFileOnly(Dataset dataset, MultipartFile file) throws IOException {
        log.info("Uploading single file to Cloudinary: {} for dataset: {}", file.getOriginalFilename(), dataset.getId());
        
        // Upload file to Cloudinary - use first project's ID if available, otherwise use "independent"
        String projectFolder = dataset.getProjects().isEmpty() 
            ? "independent" 
            : dataset.getProjects().iterator().next().getId().toString();
        
        Map<String, Object> uploadResult = cloudinaryService.uploadFile(file, projectFolder, dataset.getId().toString());
        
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
                .orElseThrow(() -> new RuntimeException("Dataset not found with id: " + id));
        return mapToResponse(dataset);
    }

    @Transactional(readOnly = true)
    public List<com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DataItemResponse> getDataItemsByDataset(Long datasetId) {
        return dataItemRepository.findByDatasetIdAndIsDeletedFalse(datasetId)
                .stream()
                .map(this::mapDataItemToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Get files from storage (for datasets where DataItems haven't been created yet)
     * This is useful after upload but before annotation task starts
     */
    @Transactional(readOnly = true)
    public List<com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DataItemResponse> getDatasetFiles(Long datasetId) {
        Dataset dataset = datasetRepository.findByIdAndIsDeletedFalse(datasetId)
                .orElseThrow(() -> new RuntimeException("Dataset not found with id: " + datasetId));
        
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
                dataset.getId().toString()
            );
            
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
                                    "public_id", publicId
                                )
                        );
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
                .orElseThrow(() -> new RuntimeException("Dataset not found with id: " + datasetId));
        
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
                .orElseThrow(() -> new RuntimeException("Dataset not found with id: " + datasetId));
        
        log.info("Replacing files for dataset: {}", datasetId);
        
        if (files == null || files.isEmpty()) {
            throw new RuntimeException("No files provided for replacement");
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
                .orElseThrow(() -> new RuntimeException("Dataset not found with id: " + id));
        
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
                dataset.getId().toString()
            );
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
    public DatasetResponse updateDataset(Long id, com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.UpdateDatasetRequest request) {
        Dataset dataset = datasetRepository.findByIdAndIsDeletedFalse(id)
                .orElseThrow(() -> new RuntimeException("Dataset not found with id: " + id));
        
        dataset.setName(request.getName());
        
        Dataset updatedDataset = datasetRepository.save(dataset);
        log.info("Updated dataset: {}", id);
        
        return mapToResponse(updatedDataset);
    }
    
    @Transactional
    public DatasetResponse attachDatasetToProject(Long datasetId, Long projectId) {
        Dataset dataset = datasetRepository.findByIdAndIsDeletedFalse(datasetId)
                .orElseThrow(() -> new RuntimeException("Dataset not found with id: " + datasetId));
        
        Project project = projectRepository.findByIdAndIsDeletedFalse(projectId)
                .orElseThrow(() -> new RuntimeException("Project not found with id: " + projectId));
        
        // Check if already attached
        if (dataset.getProjects().stream().anyMatch(p -> p.getId().equals(projectId))) {
            throw new RuntimeException("Dataset is already attached to project: " + projectId);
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
                .orElseThrow(() -> new RuntimeException("Dataset not found with id: " + datasetId));
        
        Project project = projectRepository.findByIdAndIsDeletedFalse(projectId)
                .orElseThrow(() -> new RuntimeException("Project not found with id: " + projectId));
        
        // Check if attached
        if (dataset.getProjects().stream().noneMatch(p -> p.getId().equals(projectId))) {
            throw new RuntimeException("Dataset is not attached to project: " + projectId);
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
                .orElseThrow(() -> new RuntimeException("Dataset not found with id: " + datasetId));
        
        if (!dataset.getProjects().isEmpty()) {
            throw new RuntimeException("This dataset is attached to a project. Use project-specific upload endpoint.");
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
     * Extract ZIP file for independent dataset, upload to Cloudinary, and create DataItems immediately
     */
    private void extractFilesOnlyIndependent(Dataset dataset, MultipartFile zipFile) throws IOException {
        log.info("Extracting ZIP file: {} for independent dataset: {}", zipFile.getOriginalFilename(), dataset.getId());
        
        // Extract ZIP file to temporary location
        List<String> extractedFilePaths = fileStorageService.extractZipFile(
            zipFile, 
            "independent", 
            dataset.getId().toString()
        );
        
        // Upload each extracted file to Cloudinary and create DataItem
        int createdCount = 0;
        for (String filePath : extractedFilePaths) {
            try {
                java.io.File file = new java.io.File(fileStorageService.getUploadDir(), filePath);
                if (file.exists()) {
                    Map<String, Object> uploadResult = cloudinaryService.uploadFile(file, "independent", dataset.getId().toString());
                    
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
        
        log.info("Uploaded {} files from ZIP to Cloudinary and created {} DataItems", extractedFilePaths.size(), createdCount);
    }
    
    /**
     * Upload single file for independent dataset to Cloudinary and create DataItem immediately
     */
    private void saveFileOnlyIndependent(Dataset dataset, MultipartFile file) throws IOException {
        log.info("Uploading single file to Cloudinary: {} for independent dataset: {}", file.getOriginalFilename(), dataset.getId());
        
        // For independent datasets, use "independent" as the project folder
        Map<String, Object> uploadResult = cloudinaryService.uploadFile(file, "independent", dataset.getId().toString());
        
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
     * Initialize DataItems from existing files in Cloudinary (for backward compatibility)
     * This is called when an annotation task is created for a dataset
     * NOTE: DataItems are now created automatically during file upload,
     *       so this method will skip if DataItems already exist
     * @param datasetId The dataset ID
     */
    @Transactional
    public void initializeDataItemsFromFiles(Long datasetId) {
        Dataset dataset = datasetRepository.findByIdAndIsDeletedFalse(datasetId)
                .orElseThrow(() -> new RuntimeException("Dataset not found with id: " + datasetId));
        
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
                dataset.getId().toString()
            );
            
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
            
            log.info("Successfully initialized {} DataItems from Cloudinary for dataset {}", cloudinaryFiles.size(), datasetId);
            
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

    private com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DataItemResponse mapDataItemToResponse(DataItem dataItem) {
        return new com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DataItemResponse(
                dataItem.getId(),
                dataItem.getDataset().getId(),
                dataItem.getFileName(),
                dataItem.getFileUrl(),
                dataItem.getMetadata()
        );
    }
}
