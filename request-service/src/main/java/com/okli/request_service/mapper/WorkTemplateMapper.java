package com.okli.request_service.mapper;

import com.okli.request_service.dto.response.WorkTemplatesResponseDto;
import com.okli.request_service.entity.WorkTemplate;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring",
        uses = {
                DirectionMapper.class
        },
        typeConversionPolicy = ReportingPolicy.IGNORE)
public interface WorkTemplateMapper {

    @Mapping(target = "directionResponseDto", source = "directionWork")
    WorkTemplatesResponseDto toWorkTemplatesDto(WorkTemplate workTemplate);

}
