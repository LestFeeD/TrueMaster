package com.okli.user_service.dto.response.page_response;

import com.okli.user_service.dto.response.CounterpartyListResponseDto;

import java.util.List;

public record PageCounterpartyResponseDto(
        List<CounterpartyListResponseDto> counterpartyListResponseDtoList,
        int pageNumber,
        int elementToPage,
        int countPage,
        long countElements
        ) {
}
