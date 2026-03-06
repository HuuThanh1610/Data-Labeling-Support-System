package com.thanhnh.datalabel.datalabelingsupportsystem.dto.review;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ErrorTypeResponse {
    private Long id;
    private String name;
    private String severity;
}
