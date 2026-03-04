package com.thanhnh.datalabel.datalabelingsupportsystem.dto.review;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ErrorTypeRequest {
    @NotBlank(message = "Error type name is required")
    private String name;

    @Pattern(regexp = "CRITICAL|MAJOR|MINOR", message = "Severity must be CRITICAL, MAJOR, or MINOR")
    private String severity;
}
