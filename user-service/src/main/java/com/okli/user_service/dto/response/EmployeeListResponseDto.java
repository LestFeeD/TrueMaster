package com.okli.user_service.dto.response;

import com.okli.user_service.entity.Post;

import java.util.List;

public record EmployeeListResponseDto(
        Long id,
        String name,
        String surname,
        String contactNumber,
        String email,
        String post,
        String comment,
        List<RoleResponseDto> roleResponseDtoList
) {
}
