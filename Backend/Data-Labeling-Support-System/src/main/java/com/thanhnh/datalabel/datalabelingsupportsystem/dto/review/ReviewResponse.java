package com.thanhnh.datalabel.datalabelingsupportsystem.dto.review;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.ReviewStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReviewResponse {
    private Long id;
    private Long annotationId;
    private Long reviewerId;
    private String reviewerName;
    private ReviewStatus status;
    private String comment;
    private LocalDateTime reviewedAt;
    private List<ErrorTypeResponse> errorTypes;
}
