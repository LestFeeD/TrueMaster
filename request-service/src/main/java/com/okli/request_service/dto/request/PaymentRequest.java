package com.okli.request_service.dto.request;

import java.time.LocalDate;

public record PaymentRequest(
        Integer page,
        Integer size,
        String sortedField,
        String sortDirection,
        Long paymentMethod,
        LocalDate datePaymentFrom,
        LocalDate datePaymentTo
) {
    public PaymentRequest {
        if(page == null) page = 0;
        if(size == null) size = 10;
        if(sortedField == null) sortedField = "datePayment";
        if(sortDirection == null) sortDirection = "asc";
    }
}