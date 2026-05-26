package com.okli.request_service.mapper;

import com.okli.request_service.dto.response.FileOrderResponseDto;
import com.okli.request_service.entity.FileOrder;
import org.mapstruct.Mapper;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring", typeConversionPolicy = ReportingPolicy.IGNORE)
public interface FileOrderMapper {

    FileOrderResponseDto toFileOrderDto(FileOrder fileOrder);

}
