package com.thanhnh.datalabel.datalabelingsupportsystem.dto.export;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

/**
 * COCO format structure for ML training
 * Ref: https://cocodataset.org/#format-data
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class COCOExportData {
    private InfoData info;
    private List<ImageData> images;
    private List<AnnotationData> annotations;
    private List<CategoryData> categories;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class InfoData {
        private String description;
        private String version;
        private Integer year;
        private String contributor;
        private String dateCreated;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ImageData {
        private Long id;
        private String fileName;
        private String url; // Cloudinary URL
        private Integer width;
        private Integer height;
        private Map<String, Object> metadata;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class AnnotationData {
        private Long id;
        private Long imageId;
        private Integer categoryId;
        private List<Double> bbox; // [x, y, width, height]
        private Double area;
        private List<List<Double>> segmentation; // For polygon annotations
        private Integer iscrowd;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CategoryData {
        private Integer id;
        private String name;
        private String supercategory;
    }
}
