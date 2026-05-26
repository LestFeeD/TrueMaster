package com.okli.user_service.mapper;

import com.okli.user_service.dto.response.PassportResponseDto;
import com.okli.user_service.entity.Passport;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring",
        uses = {PassportAddressMapper.class},
        typeConversionPolicy = ReportingPolicy.IGNORE)
public interface PassportMapper {

    @Mapping(target = "passportAddressResponseDtos", source = "passportAddresses")
    PassportResponseDto toPassportDto(Passport passport);
}
