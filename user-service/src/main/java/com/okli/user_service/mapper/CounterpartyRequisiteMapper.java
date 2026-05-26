package com.okli.user_service.mapper;

import com.okli.user_service.dto.response.CounterpartyRequisiteResponseDto;
import com.okli.user_service.entity.CounterpartyRequisite;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring",
        uses = {
                AddressMapper.class
        },
        typeConversionPolicy = ReportingPolicy.IGNORE)
public interface CounterpartyRequisiteMapper {
    @Mapping(target = "addressResponseDto", source = "address")
    CounterpartyRequisiteResponseDto toCounterpartyRequisiteDto(CounterpartyRequisite counterpartyRequisite);
}
