package com.okli.user_service.mapper;

import com.okli.user_service.dto.response.AddressResponseDto;
import com.okli.user_service.entity.Address;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Mappings;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring", typeConversionPolicy = ReportingPolicy.IGNORE)
public interface AddressMapper {

    @Mappings({
            @Mapping(source = "city.name", target = "nameCity")
    })
    AddressResponseDto toAddressDto(Address address);

}
