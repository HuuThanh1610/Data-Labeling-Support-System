package com.thanhnh.datalabel.datalabelingsupportsystem.dto.guideline;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class GuidelineResponse {
    private Long id;
    private Long projectId;
    private String title;
    private String contentMarkdown;
    private String attachmentUrl;
}
