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
        
        // Create upload directory if it doesn't exist
        Path uploadPath = Paths.get(uploadDir, "projects", projectId, "datasets", datasetId);
        Files.createDirectories(uploadPath);

        // Save the uploaded ZIP file temporarily
        File tempZipFile = File.createTempFile("upload_", ".zip");
        zipFile.transferTo(tempZipFile);

        try (ZipFile zip = new ZipFile(tempZipFile)) {
            Enumeration<? extends ZipEntry> entries = zip.entries();
            
            while (entries.hasMoreElements()) {
                ZipEntry entry = entries.nextElement();
                
                // Skip directories and hidden files
                if (entry.isDirectory() || entry.getName().startsWith("__MACOSX") || 
                    entry.getName().contains("/.") || entry.getName().startsWith(".")) {
                    continue;
                }
                
                // Only process image files
                String fileName = getFileName(entry.getName());
                if (isImageFile(fileName)) {
                    Path filePath = uploadPath.resolve(fileName);
                    
                    // Extract file
                    try (InputStream inputStream = zip.getInputStream(entry);
                         FileOutputStream outputStream = new FileOutputStream(filePath.toFile())) {
                        
                        byte[] buffer = new byte[1024];
                        int length;
                        while ((length = inputStream.read(buffer)) > 0) {
                            outputStream.write(buffer, 0, length);
                        }
                        
                        // Store relative path
                        String relativePath = Paths.get("projects", projectId, "datasets", datasetId, fileName).toString();
                        extractedFiles.add(relativePath);
                        log.info("Extracted file: {}", fileName);
                    }
                }
            }
        } finally {
            // Delete temporary ZIP file
            tempZipFile.delete();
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
}
