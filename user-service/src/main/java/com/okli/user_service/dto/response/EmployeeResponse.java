package com.okli.user_service.dto.response;

import java.util.List;

    public record EmployeeResponse(
            Long id,
            String name,
            String surname,
            List<RoleResponseDto> roleResponseDtoList,
            String post
    ) {
    }
