package com.okli.user_service.dto.create;

import com.okli.user_service.entity.enums.AddressType;
import jakarta.validation.constraints.Size;

public record AddressCreateDto(

        @Size(max = 60, message = "Street must not exceed 60 characters")
        String street,

        @Size(max = 4, message = "Home must not exceed 4 characters")
        String home,

        String nameCity,
        AddressType addressType
) {
}
