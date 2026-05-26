package com.okli.user_service.dto.response;

import com.okli.user_service.entity.enums.AddressType;

public record PassportAddressResponseDto(
        AddressResponseDto addressResponseDto,
        AddressType addressType
) {
}
