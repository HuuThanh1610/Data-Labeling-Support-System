package com.thanhnh.datalabel.datalabelingsupportsystem.dto.review;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReviewRequest {
    @NotNull(message = "Annotation ID is required")
    private Long annotationId;

    @NotNull(message = "Review status is required")
    private ReviewStatus status;

    private String comment;

    // List of error type IDs (used when status is REJECTED)
    private List<Long> errorTypeIds;
    
    // Review task ID is required to link review to a specific review task
    @NotNull(message = "Review task ID is required")
    private Long reviewTaskId;
}
