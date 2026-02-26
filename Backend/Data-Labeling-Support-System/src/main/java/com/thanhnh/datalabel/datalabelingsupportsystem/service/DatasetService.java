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

    @Transactional
    public DatasetResponse createDataset(Long projectId, CreateDatasetRequest request) {
        Project project = projectRepository.findByIdAndIsDeletedFalse(projectId)
                .orElseThrow(() -> new RuntimeException("Project not found with id: " + projectId));

        Dataset dataset = new Dataset();
        dataset.getProjects().add(project);
        dataset.setName(request.getName());
        dataset.setStorageUrl(request.getStorageUrl());
        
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
                            // Extract ZIP files only (DataItems will be created when annotation task starts)
                            extractFilesOnly(savedDataset, file);
                        } else {
                            // Single file upload only (DataItems will be created when annotation task starts)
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
     * Extract ZIP file to storage without creating DataItem records
     * DataItems will be created later when annotation task starts
     */
    private void extractFilesOnly(Dataset dataset, MultipartFile zipFile) throws IOException {
        log.info("Extracting ZIP file: {} for dataset: {}", zipFile.getOriginalFilename(), dataset.getId());
        
        // Extract ZIP file - use first project's ID if available, otherwise use "independent"
        String projectFolder = dataset.getProjects().isEmpty() 
            ? "independent" 
            : dataset.getProjects().iterator().next().getId().toString();
        
        List<String> extractedFilePaths = fileStorageService.extractZipFile(
            zipFile, 
            projectFolder, 
            dataset.getId().toString()
        );
        
        log.info("Extracted {} files from ZIP (DataItems will be created when task starts)", extractedFilePaths.size());
    }

    /**
     * Save single file to storage without creating DataItem record
     * DataItem will be created later when annotation task starts
     */
    private void saveFileOnly(Dataset dataset, MultipartFile file) throws IOException {
        log.info("Uploading single file: {} for dataset: {}", file.getOriginalFilename(), dataset.getId());
        
        // Save file - use first project's ID if available, otherwise use "independent"
        String projectFolder = dataset.getProjects().isEmpty() 
            ? "independent" 
            : dataset.getProjects().iterator().next().getId().toString();
        
        String filePath = fileStorageService.saveFile(
            file, 
            projectFolder, 
            dataset.getId().toString()
        );
        
        log.info("Saved file: {} (DataItem will be created when task starts)", file.getOriginalFilename());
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
        
        // If no DataItems exist, scan filesystem
        String projectFolder = dataset.getProjects().isEmpty() 
            ? "independent" 
            : dataset.getProjects().iterator().next().getId().toString();
        
        try {
            List<String> filePaths = fileStorageService.listDatasetFiles(projectFolder, dataset.getId().toString());
            
            // Convert file paths to DataItemResponse (without DB records)
            return filePaths.stream()
                    .map(filePath -> {
                        String fileName = filePath.substring(filePath.lastIndexOf("/") + 1);
                        return new com.thanhnh.datalabel.datalabelingsupportsystem.dto.dataset.DataItemResponse(
                                null, // No ID yet (not in database)
                                datasetId,
                                fileName,
                                "/api/files/" + filePath,
                                Map.of("source", "filesystem_scan", "note", "DataItem not yet created")
                        );
                    })
                    .collect(Collectors.toList());
        } catch (IOException e) {
            log.error("Error listing files for dataset {}", datasetId, e);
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
                            // Extract ZIP files only (DataItems will be created when annotation task starts)
                            extractFilesOnly(dataset, file);
                        } else {
                            // Single file upload only (DataItems will be created when annotation task starts)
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
        
        // Get project folder
        String projectFolder = dataset.getProjects().isEmpty() 
            ? "independent" 
            : dataset.getProjects().iterator().next().getId().toString();
        
        // Delete all old data items (soft delete)
        List<DataItem> oldDataItems = dataItemRepository.findByDatasetIdAndIsDeletedFalse(datasetId);
        oldDataItems.forEach(item -> item.setIsDeleted(true));
        dataItemRepository.saveAll(oldDataItems);
        log.info("Soft deleted {} old data items", oldDataItems.size());
        
        // Delete physical files
        fileStorageService.deleteDatasetFiles(projectFolder, dataset.getId().toString());
        log.info("Deleted old physical files");
        
        // Upload new files (DataItems will be created when task starts)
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
        
        // Soft delete all data items
        List<DataItem> dataItems = dataItemRepository.findByDatasetIdAndIsDeletedFalse(id);
        dataItems.forEach(item -> item.setIsDeleted(true));
        dataItemRepository.saveAll(dataItems);
        
        // Delete physical files
        String projectFolder = dataset.getProjects().isEmpty() 
            ? "independent" 
            : dataset.getProjects().iterator().next().getId().toString();
        fileStorageService.deleteDatasetFiles(
            projectFolder, 
            dataset.getId().toString()
        );
        
        log.info("Deleted dataset: {}", id);
    }

    private DatasetResponse mapToResponse(Dataset dataset) {
        int itemCount = dataItemRepository.findByDatasetIdAndIsDeletedFalse(dataset.getId()).size();
        
        // Get all project IDs
        List<Long> allProjectIds = dataset.getProjects().stream()
                .filter(project -> !project.getIsDeleted())
                .map(project -> project.getId())
                .collect(Collectors.toList());
        
        // For backward compatibility, return the first project's ID if available
        Long projectId = allProjectIds.isEmpty() ? null : allProjectIds.get(0);
        
        DatasetResponse response = new DatasetResponse();
        response.setId(dataset.getId());
        response.setProjectId(projectId);
        response.setProjectIds(allProjectIds);
        response.setName(dataset.getName());
        response.setStorageUrl(dataset.getStorageUrl());
        response.setItemCount(itemCount);
        
        return response;
    }

    // ========== Independent Dataset Methods ==========
    
    @Transactional
    public DatasetResponse createIndependentDataset(CreateDatasetRequest request) {
        Dataset dataset = new Dataset();
        // Independent dataset - no projects added to the Set
        dataset.setName(request.getName());
        dataset.setStorageUrl(request.getStorageUrl());
        
        Dataset savedDataset = datasetRepository.save(dataset);
        
        // Handle file uploads
        if (request.getFiles() != null && !request.getFiles().isEmpty()) {
            for (MultipartFile file : request.getFiles()) {
                if (!file.isEmpty()) {
                    try {
                        // For independent datasets, only save files (DataItems created when task starts)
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
        dataset.setStorageUrl(request.getStorageUrl());
        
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
     * Extract ZIP file for independent dataset without creating DataItem records
     * DataItems will be created later when annotation task starts
     */
    private void extractFilesOnlyIndependent(Dataset dataset, MultipartFile zipFile) throws IOException {
        log.info("Extracting ZIP file: {} for independent dataset: {}", zipFile.getOriginalFilename(), dataset.getId());
        
        // For independent datasets, use "independent" as the project folder
        List<String> extractedFilePaths = fileStorageService.extractZipFile(
            zipFile, 
            "independent", 
            dataset.getId().toString()
        );
        
        log.info("Extracted {} files from ZIP (DataItems will be created when task starts)", extractedFilePaths.size());
    }
    
    /**
     * Save single file for independent dataset without creating DataItem record
     * DataItem will be created later when annotation task starts
     */
    private void saveFileOnlyIndependent(Dataset dataset, MultipartFile file) throws IOException {
        log.info("Uploading single file: {} for independent dataset: {}", file.getOriginalFilename(), dataset.getId());
        
        // For independent datasets, use "independent" as the project folder
        String filePath = fileStorageService.saveFile(
            file, 
            "independent", 
            dataset.getId().toString()
        );
        
        log.info("Saved file: {} (DataItem will be created when task starts)", file.getOriginalFilename());
    }

    /**
     * Initialize DataItems from existing files in storage
     * This is called when an annotation task is created for a dataset
     * @param datasetId The dataset ID
     */
    @Transactional
    public void initializeDataItemsFromFiles(Long datasetId) {
        Dataset dataset = datasetRepository.findByIdAndIsDeletedFalse(datasetId)
                .orElseThrow(() -> new RuntimeException("Dataset not found with id: " + datasetId));
        
        // Check if DataItems already exist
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
            // List all files in the dataset directory
            List<String> filePaths = fileStorageService.listDatasetFiles(projectFolder, dataset.getId().toString());
            
            if (filePaths.isEmpty()) {
                log.warn("No files found for dataset {}", datasetId);
                return;
            }
            
            log.info("Initializing {} DataItems for dataset {}", filePaths.size(), datasetId);
            
            // Create DataItems for each file
            for (String filePath : filePaths) {
                String fileName = filePath.substring(filePath.lastIndexOf("/") + 1);
                
                DataItem dataItem = new DataItem();
                dataItem.setDataset(dataset);
                dataItem.setFileName(fileName);
                dataItem.setFileUrl("/api/files/" + filePath);
                
                // Add metadata
                Map<String, Object> metadata = new HashMap<>();
                metadata.put("source", "task_initialization");
                metadata.put("initializedAt", System.currentTimeMillis());
                dataItem.setMetadata(metadata);
                
                dataItemRepository.save(dataItem);
                log.debug("Created DataItem: {}", fileName);
            }
            
            log.info("Successfully initialized {} DataItems for dataset {}", filePaths.size(), datasetId);
            
        } catch (IOException e) {
            log.error("Error listing files for dataset {}", datasetId, e);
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
