package com.okli.request_service.mapper;

import com.okli.request_service.dto.response.WorkAllResponseDto;
import com.okli.request_service.entity.Work;
import com.okli.request_service.entity.WorkTemplate;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.Mappings;
import org.mapstruct.ReportingPolicy;
import org.springframework.stereotype.Component;

@Component
@Mapper(componentModel = "spring",
        uses = WorkTemplateMapper.class
        ,typeConversionPolicy = ReportingPolicy.IGNORE)
public interface WorkMapper {

    @Mapping(target = "workTemplatesResponseDto", source = "work.workTemplate")
    @Mapping(target = "workerResponseDto", ignore = true)
    WorkAllResponseDto toWorkDto(Work work);
}
