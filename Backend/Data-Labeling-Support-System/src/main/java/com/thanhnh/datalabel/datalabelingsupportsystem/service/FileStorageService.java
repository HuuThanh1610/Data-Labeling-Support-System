package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.Enumeration;
import java.util.List;
import java.util.UUID;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

@Service
@Slf4j
public class FileStorageService {

    @Value("${file.upload-dir:uploads}")
    private String uploadDir;

    public List<String> extractZipFile(MultipartFile zipFile, String projectId, String datasetId) throws IOException {
        List<String> extractedFiles = new ArrayList<>();
        
        log.info("Starting ZIP extraction: {} (size: {} bytes)", zipFile.getOriginalFilename(), zipFile.getSize());
        
        // Create upload directory if it doesn't exist
        Path uploadPath = Paths.get(uploadDir, "projects", projectId, "datasets", datasetId);
        Files.createDirectories(uploadPath);
        log.info("Upload directory created: {}", uploadPath.toAbsolutePath());

        // Save the uploaded ZIP file temporarily
        File tempZipFile = File.createTempFile("upload_", ".zip");
        zipFile.transferTo(tempZipFile);
        log.info("Temporary ZIP file created: {}", tempZipFile.getAbsolutePath());

        try (ZipFile zip = new ZipFile(tempZipFile)) {
            Enumeration<? extends ZipEntry> entries = zip.entries();
            int totalEntries = 0;
            int processedFiles = 0;
            int skippedFiles = 0;
            
            while (entries.hasMoreElements()) {
                ZipEntry entry = entries.nextElement();
                totalEntries++;
                
                log.debug("Processing entry: {} (isDir: {}, size: {})", 
                    entry.getName(), entry.isDirectory(), entry.getSize());
                
                // Skip directories and hidden files
                if (entry.isDirectory()) {
                    log.debug("Skipping directory: {}", entry.getName());
                    skippedFiles++;
                    continue;
                }
                
                if (entry.getName().startsWith("__MACOSX") || 
                    entry.getName().contains("/.") || 
                    entry.getName().startsWith(".")) {
                    log.debug("Skipping hidden/system file: {}", entry.getName());
                    skippedFiles++;
                    continue;
                }
                
                // Only process image files
                String fileName = getFileName(entry.getName());
                log.debug("Extracted filename: {} from path: {}", fileName, entry.getName());
                
                if (isImageFile(fileName)) {
                    Path filePath = uploadPath.resolve(fileName);
                    
                    // Extract file
                    try (InputStream inputStream = zip.getInputStream(entry);
                         FileOutputStream outputStream = new FileOutputStream(filePath.toFile())) {
                        
                        byte[] buffer = new byte[1024];
                        int length;
                        long totalBytes = 0;
                        while ((length = inputStream.read(buffer)) > 0) {
                            outputStream.write(buffer, 0, length);
                            totalBytes += length;
                        }
                        
                        // Store relative path
                        String relativePath = Paths.get("projects", projectId, "datasets", datasetId, fileName).toString();
                        extractedFiles.add(relativePath);
                        processedFiles++;
                        log.info("✓ Extracted file: {} ({} bytes) -> {}", fileName, totalBytes, relativePath);
                    }
                } else {
                    log.warn("Skipping non-image file: {}", fileName);
                    skippedFiles++;
                }
            }
            
            log.info("ZIP extraction completed: Total entries={}, Processed={}, Skipped={}, Extracted files={}", 
                totalEntries, processedFiles, skippedFiles, extractedFiles.size());
            
        } finally {
            // Delete temporary ZIP file
            boolean deleted = tempZipFile.delete();
            log.info("Temporary ZIP file deleted: {}", deleted);
        }

        return extractedFiles;
    }

    public String saveFile(MultipartFile file, String projectId, String datasetId) throws IOException {
        // Create upload directory if it doesn't exist
        Path uploadPath = Paths.get(uploadDir, "projects", projectId, "datasets", datasetId);
        Files.createDirectories(uploadPath);

        // Generate unique filename
        String originalFilename = file.getOriginalFilename();
        String extension = originalFilename != null && originalFilename.contains(".") 
            ? originalFilename.substring(originalFilename.lastIndexOf(".")) 
            : "";
        String uniqueFilename = UUID.randomUUID().toString() + extension;

        // Save file
        Path filePath = uploadPath.resolve(uniqueFilename);
        Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

        // Return relative path
        return Paths.get("projects", projectId, "datasets", datasetId, uniqueFilename).toString();
    }

    private String getFileName(String entryName) {
        // Extract just the filename from the full path
        String[] parts = entryName.split("/");
        return parts[parts.length - 1];
    }

    private boolean isImageFile(String fileName) {
        String lowerCase = fileName.toLowerCase();
        return lowerCase.endsWith(".jpg") || lowerCase.endsWith(".jpeg") || 
               lowerCase.endsWith(".png") || lowerCase.endsWith(".gif") || 
               lowerCase.endsWith(".bmp") || lowerCase.endsWith(".webp") ||
               lowerCase.endsWith(".svg");
    }

    public void deleteFile(String filePath) {
        try {
            Path path = Paths.get(uploadDir, filePath);
            Files.deleteIfExists(path);
            log.info("Deleted file: {}", filePath);
        } catch (IOException e) {
            log.error("Error deleting file: {}", filePath, e);
        }
    }

    public void deleteDatasetFiles(String projectId, String datasetId) {
        try {
            Path datasetPath = Paths.get(uploadDir, "projects", projectId, "datasets", datasetId);
            if (Files.exists(datasetPath)) {
                Files.walk(datasetPath)
                    .sorted((a, b) -> b.compareTo(a)) // Delete files before directories
                    .forEach(path -> {
                        try {
                            Files.delete(path);
                        } catch (IOException e) {
                            log.error("Error deleting: {}", path, e);
                        }
                    });
                log.info("Deleted dataset files for dataset: {}", datasetId);
            }
        } catch (IOException e) {
            log.error("Error deleting dataset files", e);
        }
    }

    /**
     * List all files in a dataset directory
     * @return List of relative file paths
     */
    public List<String> listDatasetFiles(String projectId, String datasetId) throws IOException {
        List<String> files = new ArrayList<>();
        Path datasetPath = Paths.get(uploadDir, "projects", projectId, "datasets", datasetId);
        
        if (!Files.exists(datasetPath)) {
            log.warn("Dataset directory does not exist: {}", datasetPath);
            return files;
        }
        
        Files.walk(datasetPath)
            .filter(Files::isRegularFile)
            .filter(path -> isImageFile(path.getFileName().toString()))
            .forEach(path -> {
                String relativePath = Paths.get("projects", projectId, "datasets", datasetId, path.getFileName().toString()).toString();
                files.add(relativePath);
            });
        
        log.info("Found {} files in dataset {}", files.size(), datasetId);
        return files;
    }
    
    /**
     * Get the upload directory path
     * @return Upload directory path
     */
    public String getUploadDir() {
        return uploadDir;
    }
}
