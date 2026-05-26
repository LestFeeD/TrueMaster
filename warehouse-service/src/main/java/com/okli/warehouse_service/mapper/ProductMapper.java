package com.okli.warehouse_service.mapper;

import com.okli.warehouse_service.dto.response.ProductListDtoResponse;
import com.okli.warehouse_service.dto.response.ProductResponseDto;
import com.okli.warehouse_service.dto.response.ProductSupResponseDto;
import com.okli.warehouse_service.entity.Product;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Mappings;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring",
        uses = {
        WarehouseMapper.class,
        UnitMeasurementMapper.class,
        ImageProductMapper.class
        },
        typeConversionPolicy = ReportingPolicy.IGNORE)
public interface ProductMapper {


    @Mappings({
            @Mapping(source = "unitMeasurement.name", target = "unitMeasurement")
    })
    ProductListDtoResponse toProductListDto(Product product);

    //TODO: Надо тут вывод картинко
    @Mappings({
            @Mapping(source = "name", target = "name"),
            @Mapping(source = "product.warehouse", target = "warehouseResponseDto"),
            @Mapping(source = "product.unitMeasurement", target = "unitMeasurementResponseDto")
    })
    ProductResponseDto toProductDto(Product product);


    // ProductSupResponseDto toProductSupDto(Product product);

    @Mappings({
            @Mapping(source = "product.name", target = "name"),
            @Mapping(source = "product.retailPrice", target = "retailPrice"),
            @Mapping(source = "product.unitMeasurement", target = "unitMeasurementResponseDto")
    })
    ProductSupResponseDto toProductSupResponseDto(Product product);
}
