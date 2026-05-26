package com.okli.user_service.mapper;

import com.okli.user_service.dto.response.FileCounterpartyResponseDto;
import com.okli.user_service.entity.FileCounterparty;
import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring",
        typeConversionPolicy = ReportingPolicy.IGNORE)
public interface FileCounterpartyMapper {
    FileCounterpartyResponseDto toFileCounterpartyDto(FileCounterparty fileCounterparty);

}
