package com.okli.user_service.dto.response.page_response;

import com.okli.user_service.dto.response.CityResponseDto;

import java.util.List;

public record PageCityResponseDto(
        List<CityResponseDto> cityResponseDtoList,
        int pageNumber,
        int elementToPage,
        int countPage,
        long countElements
) {
}
