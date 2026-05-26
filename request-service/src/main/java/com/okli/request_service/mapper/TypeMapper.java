package com.okli.request_service.mapper;

import com.okli.request_service.dto.response.TypeResponseDto;
import com.okli.request_service.entity.TypeOrder;
import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring", typeConversionPolicy = ReportingPolicy.IGNORE)
public interface TypeMapper {
    TypeResponseDto toTypeDto(TypeOrder typeOrder);

}
