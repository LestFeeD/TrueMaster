package com.okli.user_service.dto.update;

import com.okli.user_service.entity.enums.AddressType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AddressUpdateDto(

        @Size(max = 60, message = "Street must not exceed 60 characters")
        String street,

        @Size(max = 4, message = "Home must not exceed 4 characters")
        String home,
        String nameCity,
        AddressType addressType,

        @NotNull(message = "Address id is required")
        Long id
) {
}
