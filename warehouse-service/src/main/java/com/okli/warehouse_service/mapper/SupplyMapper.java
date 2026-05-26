package com.okli.warehouse_service.mapper;

import com.okli.warehouse_service.dto.response.CounterpartyClientDto;
import com.okli.warehouse_service.dto.response.SupplyListResponseDto;
import com.okli.warehouse_service.dto.response.SupplyResponseDto;
import com.okli.warehouse_service.entity.Supply;
import com.okli.warehouse_service.entity.SupplyEntry;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Mappings;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
@Mapper(componentModel = "spring",
        uses = {
        ProductMapper.class
        },
        typeConversionPolicy = ReportingPolicy.IGNORE)
public interface SupplyMapper {

    @Mappings({
            @Mapping(source = "supplyEntry.id", target = "id"),
            @Mapping(source = "supplyEntry.invoiceNumber", target = "invoiceNumber"),
            @Mapping(source = "supplyEntry.dateSupplies", target = "dateSupplies"),
            @Mapping(source = "counterpartyClientDto", target = "counterpartyClientDto"),
            @Mapping(source = "sum", target = "sum")
    })
    SupplyListResponseDto toSupplyListDto(SupplyEntry supplyEntry, CounterpartyClientDto counterpartyClientDto, BigDecimal sum);

    @Mappings({
            @Mapping(source = "supply.id", target = "id"),
            @Mapping(source = "supply.product", target = "productSupResponseDto"),
            @Mapping(source = "supply.purchasePrice", target = "purchasePrice"),
            @Mapping(source = "supply.quantity", target = "quantity"),
            @Mapping(source = "sum", target = "sum")
    })
    SupplyResponseDto toSupplyDto(Supply supply, BigDecimal sum);
}
