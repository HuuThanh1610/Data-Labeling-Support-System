package com.thanhnh.datalabel.datalabelingsupportsystem.dto;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.UserStatus;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateUserRequest {
    
    @Email(message = "Email must be valid")
    private String email;
    
    @Size(min = 6, message = "Password must be at least 6 characters")
    private String password;
    
    @Size(max = 255, message = "Full name must not exceed 255 characters")
    private String fullName;
    
    private Long roleId;
    
    private UserStatus status;
}
