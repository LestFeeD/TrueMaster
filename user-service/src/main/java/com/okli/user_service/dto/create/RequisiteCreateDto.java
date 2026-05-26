package com.okli.user_service.dto.create;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RequisiteCreateDto(

        @Size(max = 100, message = "Bank name must not exceed 100 characters")
        String nameBank,

        @Size(max = 100, message = "City name must not exceed 100 characters")
        String nameCity,
        CounterpartyRequisiteCreateDto requisiteCreateDto,

        @Pattern(regexp = "\\d{1,12}", message = "INN must contain up to 12 digits")
        String inn,

        @Pattern(regexp = "04\\d{7}", message = "BIC must be 9 digits and start with 04")
        String bic,

        @Pattern(regexp = "\\d{1,20}", message = "Payment account must contain up to 20 digits")
        String paymentAccount,

        @Pattern(regexp = "\\d{1,20}", message = "Correspondent account must contain up to 20 digits")
        String correspondentAccount

) {
}
