package com.okli.user_service.dto.request;

public record LoginRequestDto(
        String email,
        String password
) {
}
