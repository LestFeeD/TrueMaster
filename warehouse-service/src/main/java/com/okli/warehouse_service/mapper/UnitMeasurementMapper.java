package com.okli.warehouse_service.mapper;

import com.okli.warehouse_service.dto.response.UnitMeasurementResponseDto;
import com.okli.warehouse_service.entity.UnitMeasurement;
import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring",
        typeConversionPolicy = ReportingPolicy.IGNORE)
public interface UnitMeasurementMapper {

    UnitMeasurementResponseDto toUnitMeasurementDto(UnitMeasurement unitMeasurement);
}
