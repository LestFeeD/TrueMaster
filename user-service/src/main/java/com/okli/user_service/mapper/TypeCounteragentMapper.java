package com.okli.user_service.mapper;

import com.okli.user_service.dto.response.TypeCounteragentResponseDto;
import com.okli.user_service.entity.TypeCounteragent;
import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring", typeConversionPolicy = ReportingPolicy.IGNORE)
public interface TypeCounteragentMapper {

    TypeCounteragentResponseDto toTypeCounteragentDto(TypeCounteragent typeCounteragent);

}
