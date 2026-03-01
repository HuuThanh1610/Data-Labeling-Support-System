package com.thanhnh.datalabel.datalabelingsupportsystem.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class CloudinaryService {
    
    private final Cloudinary cloudinary;
    
    /**
     * Upload file to Cloudinary with organized folder structure
     * @param file MultipartFile to upload
     * @param projectId Project ID for folder organization
     * @param datasetId Dataset ID for folder organization
     * @return Cloudinary upload result containing public_id, secure_url, etc.
     */
    public Map<String, Object> uploadFile(MultipartFile file, String projectId, String datasetId) throws IOException {
        String folder = String.format("projects/%s/datasets/%s", projectId, datasetId);
        
        Map<String, Object> uploadResult = cloudinary.uploader().upload(
            file.getBytes(),
            ObjectUtils.asMap(
                "folder", folder,
                "resource_type", "auto",
                "use_filename", true,
                "unique_filename", true
            )
        );
        
        log.info("Uploaded file to Cloudinary: {}", uploadResult.get("public_id"));
        return uploadResult;
    }
    
    /**
     * Upload file from java.io.File to Cloudinary with organized folder structure
     * @param file File object to upload
     * @param projectId Project ID for folder organization
     * @param datasetId Dataset ID for folder organization
     * @return Cloudinary upload result containing public_id, secure_url, etc.
     */
    public Map<String, Object> uploadFile(java.io.File file, String projectId, String datasetId) throws IOException {
        String folder = String.format("projects/%s/datasets/%s", projectId, datasetId);
        
        Map<String, Object> uploadResult = cloudinary.uploader().upload(
            file,
            ObjectUtils.asMap(
                "folder", folder,
                "resource_type", "auto",
                "use_filename", true,
                "unique_filename", true
            )
        );
        
        log.info("Uploaded file to Cloudinary: {}", uploadResult.get("public_id"));
        return uploadResult;
    }
    
    /**
     * Delete a file from Cloudinary by public_id
     * @param publicId The Cloudinary public_id of the file
     */
    public void deleteFile(String publicId) throws Exception {
        Map<String, Object> result = cloudinary.uploader().destroy(publicId, ObjectUtils.emptyMap());
        log.info("Deleted file from Cloudinary: {} - Result: {}", publicId, result.get("result"));
    }
    
    /**
     * Delete all files in a dataset folder
     * @param projectId Project ID
     * @param datasetId Dataset ID
     */
    public void deleteDatasetFolder(String projectId, String datasetId) throws Exception {
        String folder = String.format("projects/%s/datasets/%s", projectId, datasetId);
        
        // Delete all resources in the folder
        Map<String, Object> result = cloudinary.api().deleteResourcesByPrefix(
            folder,
            ObjectUtils.emptyMap()
        );
        
        log.info("Deleted dataset folder from Cloudinary: {} - Result: {}", folder, result);
    }
    
    /**
     * List all files in a dataset folder
     * @param projectId Project ID
     * @param datasetId Dataset ID
     * @return List of file metadata from Cloudinary
     */
    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> listDatasetFiles(String projectId, String datasetId) throws Exception {
        String folder = String.format("projects/%s/datasets/%s", projectId, datasetId);
        
        Map<String, Object> result = cloudinary.api().resources(
            ObjectUtils.asMap(
                "type", "upload",
                "prefix", folder,
                "max_results", 500
            )
        );
        
        List<Map<String, Object>> resources = (List<Map<String, Object>>) result.get("resources");
        log.info("Listed {} files from Cloudinary folder: {}", resources.size(), folder);
        
        return resources;
    }
}
