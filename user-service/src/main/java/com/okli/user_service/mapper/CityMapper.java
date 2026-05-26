package com.okli.user_service.mapper;

import com.okli.user_service.dto.response.CityResponseDto;
import com.okli.user_service.entity.City;
import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring", typeConversionPolicy = ReportingPolicy.IGNORE)
public interface CityMapper {

    CityResponseDto toCityDto(City city);

}
