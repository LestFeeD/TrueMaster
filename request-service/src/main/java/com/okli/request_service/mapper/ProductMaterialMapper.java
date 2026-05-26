package com.okli.request_service.mapper;

import com.okli.request_service.dto.client_dto.ProductClientDto;
import com.okli.request_service.dto.response.ProductMaterialAllResponseDto;
import com.okli.request_service.entity.ProductMaterial;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Mappings;
import org.mapstruct.ReportingPolicy;

import java.math.BigDecimal;

@Mapper(componentModel = "spring", typeConversionPolicy = ReportingPolicy.IGNORE)
public interface ProductMaterialMapper {

    @Mappings({
            @Mapping(source = "productMaterial.id", target = "id"),
            @Mapping(source = "productClientDto", target = "productClientDto"),
            @Mapping(source = "productMaterial.quantity", target = "quantity"),
            @Mapping(source = "productMaterial.discount", target = "discount"),
            @Mapping(source = "amount", target = "amount")
    })
    ProductMaterialAllResponseDto toProductMaterialDto(ProductClientDto productClientDto, ProductMaterial productMaterial, BigDecimal amount);
}
