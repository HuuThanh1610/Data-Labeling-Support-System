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
                            // Extract ZIP and create DataItems
                            extractAndCreateDataItems(savedDataset, file);
                        } else {
                            // Single file upload
                            createDataItem(savedDataset, file);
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

    private void extractAndCreateDataItems(Dataset dataset, MultipartFile zipFile) throws IOException {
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
        
        log.info("Extracted {} files from ZIP", extractedFilePaths.size());
        
        // Create DataItems for each extracted file
        for (String filePath : extractedFilePaths) {
            String fileName = filePath.substring(filePath.lastIndexOf("/") + 1);
            
            DataItem dataItem = new DataItem();
            dataItem.setDataset(dataset);
            dataItem.setFileName(fileName);
            dataItem.setFileUrl("/api/files/" + filePath);
            
            // Add metadata
            Map<String, Object> metadata = new HashMap<>();
            metadata.put("source", "zip_upload");
            metadata.put("originalZip", zipFile.getOriginalFilename());
            metadata.put("uploadedAt", System.currentTimeMillis());
            dataItem.setMetadata(metadata);
            
            dataItemRepository.save(dataItem);
            log.info("Created DataItem: {}", fileName);
        }
    }

    private void createDataItem(Dataset dataset, MultipartFile file) throws IOException {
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
        
        // Create DataItem
        DataItem dataItem = new DataItem();
        dataItem.setDataset(dataset);
        dataItem.setFileName(file.getOriginalFilename());
        dataItem.setFileUrl("/api/files/" + filePath);
        
        // Add metadata
        Map<String, Object> metadata = new HashMap<>();
        metadata.put("source", "single_upload");
        metadata.put("fileSize", file.getSize());
        metadata.put("contentType", file.getContentType());
        metadata.put("uploadedAt", System.currentTimeMillis());
        dataItem.setMetadata(metadata);
        
        dataItemRepository.save(dataItem);
        log.info("Created DataItem: {}", file.getOriginalFilename());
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
                            extractAndCreateDataItems(dataset, file);
                        } else {
                            // Single file upload
                            createDataItem(dataset, file);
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
        
        // Upload new files
        for (MultipartFile file : files) {
            try {
                if (isZipFile(file)) {
                    log.info("Processing ZIP file: {}", file.getOriginalFilename());
                    extractAndCreateDataItems(dataset, file);
                } else {
                    log.info("Processing single file: {}", file.getOriginalFilename());
                    createDataItem(dataset, file);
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
                        // For independent datasets, use a special folder structure
                        if (isZipFile(file)) {
                            extractAndCreateDataItemsIndependent(savedDataset, file);
                        } else {
                            createDataItemIndependent(savedDataset, file);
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
                            extractAndCreateDataItemsIndependent(dataset, file);
                        } else {
                            createDataItemIndependent(dataset, file);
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
    
    private void extractAndCreateDataItemsIndependent(Dataset dataset, MultipartFile zipFile) throws IOException {
        log.info("Extracting ZIP file: {} for independent dataset: {}", zipFile.getOriginalFilename(), dataset.getId());
        
        // For independent datasets, use "independent" as the project folder
        List<String> extractedFilePaths = fileStorageService.extractZipFile(
            zipFile, 
            "independent", 
            dataset.getId().toString()
        );
        
        log.info("Extracted {} files from ZIP", extractedFilePaths.size());
        
        for (String filePath : extractedFilePaths) {
            String fileName = filePath.substring(filePath.lastIndexOf("/") + 1);
            
            DataItem dataItem = new DataItem();
            dataItem.setDataset(dataset);
            dataItem.setFileName(fileName);
            dataItem.setFileUrl("/api/files/" + filePath);
            
            Map<String, Object> metadata = new HashMap<>();
            metadata.put("source", "zip_upload");
            metadata.put("originalZip", zipFile.getOriginalFilename());
            metadata.put("uploadedAt", System.currentTimeMillis());
            dataItem.setMetadata(metadata);
            
            dataItemRepository.save(dataItem);
            log.info("Created DataItem: {}", fileName);
        }
    }
    
    private void createDataItemIndependent(Dataset dataset, MultipartFile file) throws IOException {
        log.info("Uploading single file: {} for independent dataset: {}", file.getOriginalFilename(), dataset.getId());
        
        // For independent datasets, use "independent" as the project folder
        String filePath = fileStorageService.saveFile(
            file, 
            "independent", 
            dataset.getId().toString()
        );
        
        DataItem dataItem = new DataItem();
        dataItem.setDataset(dataset);
        dataItem.setFileName(file.getOriginalFilename());
        dataItem.setFileUrl("/api/files/" + filePath);
        
        Map<String, Object> metadata = new HashMap<>();
        metadata.put("source", "single_upload");
        metadata.put("fileSize", file.getSize());
        metadata.put("contentType", file.getContentType());
        metadata.put("uploadedAt", System.currentTimeMillis());
        dataItem.setMetadata(metadata);
        
        dataItemRepository.save(dataItem);
        log.info("Created DataItem: {}", file.getOriginalFilename());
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
