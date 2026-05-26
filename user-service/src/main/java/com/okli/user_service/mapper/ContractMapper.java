package com.okli.user_service.mapper;

import com.okli.user_service.dto.response.ContractResponseDto;
import com.okli.user_service.dto.response.CounterpartyListResponseDto;
import com.okli.user_service.entity.Contract;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Mappings;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring",
        uses = {
                StateAgreementMapper.class
        },
        typeConversionPolicy = ReportingPolicy.IGNORE)
public interface ContractMapper {

    @Mappings({
            @Mapping(target = "stateAgreementResponseDto", source = "stateAgreement")
    })
    ContractResponseDto toContractDto(Contract contract);
}
