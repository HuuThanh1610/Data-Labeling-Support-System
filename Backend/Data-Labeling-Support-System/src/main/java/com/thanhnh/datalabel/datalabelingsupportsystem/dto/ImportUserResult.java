package com.thanhnh.datalabel.datalabelingsupportsystem.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ImportUserResult {
    private int totalRows;
    private int successCount;
    private int failureCount;
    
    @Builder.Default
    private List<UserDTO> successfulUsers = new ArrayList<>();
    
    @Builder.Default
    private List<ImportError> errors = new ArrayList<>();
    
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ImportError {
        private int row;
        private String username;
        private String email;
        private String fullName;
        private String error;
    }
}

