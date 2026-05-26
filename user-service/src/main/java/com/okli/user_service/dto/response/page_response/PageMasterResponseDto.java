package com.okli.user_service.dto.response.page_response;

import com.okli.user_service.dto.response.MastersResponseDto;

import java.util.List;

public record PageMasterResponseDto(
        List<MastersResponseDto> dtoList,
        int pageNumber,
        int elementToPage,
        int countPage,
        long countElements
) {
}
