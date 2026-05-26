package com.okli.request_service.dto.response;

public record ModelResponseDto(
        Long modelId,
        String nameModel,
        String serialNumber
) {
}
