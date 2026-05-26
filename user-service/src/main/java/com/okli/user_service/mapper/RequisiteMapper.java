package com.okli.user_service.mapper;

import com.okli.user_service.dto.response.RequisiteResponseDto;
import com.okli.user_service.entity.Requisite;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Mappings;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring",
        uses = {
                PassportMapper.class,
                CounterpartyRequisiteMapper.class
        },
        typeConversionPolicy = ReportingPolicy.IGNORE)
public interface RequisiteMapper {

    @Mappings({
            @Mapping(source = "city.name", target = "nameCity"),
            @Mapping(source = "bank.name", target = "nameBank"),
            @Mapping(source = "passport", target = "passportResponseDto"),
            @Mapping(source = "counterpartyRequisite", target = "counterpartyRequisiteResponseDto")

    })
    RequisiteResponseDto toRequisiteDto(Requisite requisite);
}
