package com.thanhnh.datalabel.datalabelingsupportsystem.dto;

import com.thanhnh.datalabel.datalabelingsupportsystem.model.UserStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserDTO {
    private Long id;
    private String username;
    private String email;
    private String fullName;
    private UserStatus status;
    private Long roleId;
    private String roleName;
    private LocalDateTime createdAt;
}
