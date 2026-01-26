package com.thanhnh.datalabel.datalabelingsupportsystem.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;

@AllArgsConstructor
@Getter
@Builder
public class LoginResponse {
    private String accessToken;
    private UserDTO user;
}
