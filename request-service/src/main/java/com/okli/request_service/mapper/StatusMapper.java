package com.okli.request_service.mapper;

import com.okli.request_service.dto.response.StatusResponseDto;
import com.okli.request_service.entity.StatusOrder;
import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring", typeConversionPolicy = ReportingPolicy.IGNORE)
public interface StatusMapper {

    StatusResponseDto toStatusDto(StatusOrder statusOrder);
}
