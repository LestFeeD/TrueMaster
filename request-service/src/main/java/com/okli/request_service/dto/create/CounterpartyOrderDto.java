package com.okli.request_service.dto.create;

import java.util.Set;

public record CounterpartyOrderDto(

        Long counterpartyId,
        Set<Long> masterIdList
        ){
}
