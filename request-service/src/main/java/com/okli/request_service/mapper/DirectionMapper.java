package com.okli.request_service.mapper;

import com.okli.request_service.dto.response.DirectionResponseDto;
import com.okli.request_service.entity.DirectionWork;
import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring", typeConversionPolicy = ReportingPolicy.IGNORE)
public interface DirectionMapper {
    DirectionResponseDto toDirectionDto(DirectionWork directionWork);

}
