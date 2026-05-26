package com.okli.warehouse_service.mapper;

import com.okli.warehouse_service.dto.response.WarehouseResponseDto;
import com.okli.warehouse_service.entity.Warehouse;
import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring",
        typeConversionPolicy = ReportingPolicy.IGNORE)
public interface WarehouseMapper {

    WarehouseResponseDto toWarehouseDto(Warehouse warehouse);
}
