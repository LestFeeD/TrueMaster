package com.okli.user_service.mapper;

import com.okli.user_service.dto.response.PassportAddressResponseDto;
import com.okli.user_service.entity.PassportAddress;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring",
        uses = {
        AddressMapper.class
        },
        typeConversionPolicy = ReportingPolicy.IGNORE)
public interface PassportAddressMapper {

    @Mapping(source = "address", target = "addressResponseDto")
    PassportAddressResponseDto toPassportAddressDto(PassportAddress passportAddress);
}
