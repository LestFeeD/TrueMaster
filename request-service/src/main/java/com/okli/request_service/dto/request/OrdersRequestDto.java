package com.okli.request_service.dto.request;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record OrdersRequestDto(
        Integer page,
        Integer size,
        String sortedField,
        String sortDirection,
        List<Long> statusIdList,
        List<Long> modelIdList,
        List<Long> masterIdList,
        String clientName,
        LocalDate dateOrder,
        BigDecimal cost,
        String numberOrder,
        Long counterpartyId
) {
    public OrdersRequestDto {
        if(page == null) page = 0;
        if(size == null) size = 10;
        if(sortedField == null) sortedField = "dateOrder";
        if(sortDirection == null) sortDirection = "asc";
    }
}
