package com.okli.user_service.dto.response;

import java.math.BigDecimal;
import java.util.List;

public record CounterpartyResponseDto(
        Long id,
        String name,
        String contactNumber,
        String email,
        String webLink,
        BigDecimal workDiscount,
        BigDecimal goodDiscount,
        AddressResponseDto addressResponseDto,
        String nameTypeCounterparty,
        TypeCounteragentResponseDto typeCounteragentResponseDto,
        List<FileCounterpartyResponseDto> fileCounterpartyResponseDtoList,
        RequisiteResponseDto requisiteResponseDto

) {

}
