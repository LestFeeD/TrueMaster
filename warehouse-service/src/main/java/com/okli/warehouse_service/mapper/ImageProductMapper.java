package com.okli.warehouse_service.mapper;

import com.okli.warehouse_service.dto.response.ImageProductResponseDto;
import com.okli.warehouse_service.entity.ImageProduct;
import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring",
        typeConversionPolicy = ReportingPolicy.IGNORE)
public interface ImageProductMapper {

    ImageProductResponseDto toImageProductDto(ImageProduct imageProduct);
}
