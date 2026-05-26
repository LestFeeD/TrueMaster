package com.okli.user_service.mapper;

import com.okli.user_service.dto.response.CounterpartyListResponseDto;
import com.okli.user_service.dto.response.CounterpartyResponseDto;
import com.okli.user_service.dto.response.DiscountCounterpartyResponseDto;
import com.okli.user_service.dto.response.SupplierResponseDto;
import com.okli.user_service.entity.Counterparty;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Mappings;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring",
        uses = {
                AddressMapper.class,
                FileCounterpartyMapper.class,
                TypeCounteragentMapper.class,
                RequisiteMapper.class
        },
        typeConversionPolicy = ReportingPolicy.IGNORE)
public interface CounterpartyMapper {

    @Mappings({
            @Mapping(target = "addressResponseDto", source = "address"),
            @Mapping(target = "nameTypeCounterparty",
                    expression = "java(counterparty.getTypeCounterparty() != null ? counterparty.getTypeCounterparty().getDisplayName() : null)")    })
    CounterpartyListResponseDto toCounterpartyListDto(Counterparty counterparty);

    @Mappings({
            @Mapping(target = "nameTypeCounterparty",
                    expression = "java(counterparty.getTypeCounterparty() != null ? counterparty.getTypeCounterparty().getDisplayName() : null)"),
            @Mapping(target = "addressResponseDto", source = "address"),
            @Mapping(target = "typeCounteragentResponseDto", source = "typeCounteragent"),
            @Mapping(target = "requisiteResponseDto", source = "requisite")})
    CounterpartyResponseDto toCounterpartyDto(Counterparty counterparty);

    DiscountCounterpartyResponseDto toDiscountDto(Counterparty counterparty);

    @Mappings({
            @Mapping(target = "addressResponseDto", source = "address")
    })
    SupplierResponseDto toSupplierDto(Counterparty counterparty);


}
