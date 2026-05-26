package com.okli.user_service.mapper;

import com.okli.user_service.dto.response.StateAgreementResponseDto;
import com.okli.user_service.entity.StateAgreement;
import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring", typeConversionPolicy = ReportingPolicy.IGNORE)
public interface StateAgreementMapper {

    StateAgreementResponseDto toStateAgreementDto(StateAgreement stateAgreement);

}
